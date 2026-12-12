import { and, eq, inArray, isNull, or, sql } from 'drizzle-orm';

import { db } from '../db/client';
import {
  account,
  expense,
  expenseSplit,
  friendship,
  groupMember,
  session,
  user,
} from '../db/schema';
import { requireUserId } from '../lib/session';

/**
 * DELETE /api/me — delete the account. Personal data goes: name, email, photo, friend code,
 * sign-in accounts, sessions, friendships, group memberships and personal expenses.
 * Shared expenses and settlements stay, attributed to "Deleted user", so friends' balances
 * remain correct.
 */
export default defineEventHandler(async (event) => {
  const me = await requireUserId(event);
  await db.transaction(async (tx) => {
    // Personal expenses: outside any group, paid by me, and split with no one else.
    const shared = tx
      .select({ id: expenseSplit.expenseId })
      .from(expenseSplit)
      .where(sql`${expenseSplit.userId} <> ${me}`);
    const personal = await tx
      .select({ id: expense.id })
      .from(expense)
      .where(
        and(isNull(expense.groupId), eq(expense.paidBy, me), sql`${expense.id} not in ${shared}`),
      );
    if (personal.length)
      await tx.delete(expense).where(
        inArray(
          expense.id,
          personal.map((p) => p.id),
        ),
      );

    await tx.delete(friendship).where(or(eq(friendship.userA, me), eq(friendship.userB, me)));
    await tx.delete(groupMember).where(eq(groupMember.userId, me));
    await tx.delete(session).where(eq(session.userId, me));
    await tx.delete(account).where(eq(account.userId, me));
    await tx
      .update(user)
      .set({
        name: 'Deleted user',
        email: `deleted+${me}@users.invalid`,
        emailVerified: false,
        image: null,
        code: null,
      })
      .where(eq(user.id, me));
  });
  setResponseStatus(event, 204);
  return null;
});
