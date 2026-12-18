import { and, eq, exists, inArray, isNull, ne, not, or } from 'drizzle-orm';

import { db } from '../db/client';
import {
  account,
  expense,
  expenseSplit,
  friendship,
  groupJoinRequest,
  groupMember,
  notification,
  oauthAccessToken,
  oauthConsent,
  oauthRefreshToken,
  session,
  user,
  wishlistItem,
} from '../db/schema';
import { requireUserId } from '../lib/session';

/**
 * DELETE /api/me — delete the account. Personal data goes: name, email, photo, friend code,
 * UPI ID, sign-in accounts, sessions, AI apps' access (tokens and consents), friendships, group
 * memberships and requests to join groups, personal expenses, your wishlist and the notifications sent to you.
 * Shared expenses and settlements stay, attributed to "Deleted user", so friends' balances
 * remain correct.
 */
export default defineEventHandler(async (event) => {
  const me = await requireUserId(event);
  await db.transaction(async (tx) => {
    // Personal expenses: outside any group, paid by me, and split with no one else.
    const sharedWithSomeone = exists(
      tx
        .select({ one: expenseSplit.expenseId })
        .from(expenseSplit)
        .where(and(eq(expenseSplit.expenseId, expense.id), ne(expenseSplit.userId, me))),
    );
    const personal = await tx
      .select({ id: expense.id })
      .from(expense)
      .where(and(isNull(expense.groupId), eq(expense.paidBy, me), not(sharedWithSomeone)));
    if (personal.length)
      await tx.delete(expense).where(
        inArray(
          expense.id,
          personal.map((p) => p.id),
        ),
      );

    await tx.delete(friendship).where(or(eq(friendship.userA, me), eq(friendship.userB, me)));
    await tx.delete(groupMember).where(eq(groupMember.userId, me));
    // Requests to join a group: the user row stays (as "Deleted user"), so nothing cascades.
    await tx.delete(groupJoinRequest).where(eq(groupJoinRequest.userId, me));
    await tx.delete(notification).where(eq(notification.userId, me));
    // The user row stays (as "Deleted user"), so its cascade never runs: delete these here.
    await tx.delete(wishlistItem).where(eq(wishlistItem.userId, me));
    // Connected AI apps lose access now, not when their tokens run out.
    await tx.delete(oauthAccessToken).where(eq(oauthAccessToken.userId, me));
    await tx.delete(oauthRefreshToken).where(eq(oauthRefreshToken.userId, me));
    await tx.delete(oauthConsent).where(eq(oauthConsent.userId, me));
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
        upiId: null,
        monthlyBudgetMinor: null,
      })
      .where(eq(user.id, me));
  });
  setResponseStatus(event, 204);
  return null;
});
