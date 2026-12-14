import { and, eq, inArray } from 'drizzle-orm';
import { z } from 'zod';

import { splitWithFixed } from '#domain/balances';
import { CATEGORIES, expenseName, type Expense, type Settlement } from '#domain/types';

import { db } from '../db/client';
import { expense, expenseSplit, groupMember, settlement } from '../db/schema';
import { newId } from './codes';
import { apiError, one } from './errors';
import { connectedTo } from './graph';
import { MAX_AMOUNT_MINOR, MAX_PEOPLE } from './limits';
import { notify } from './notifications';

/**
 * The ledger's writes, shared by the app's API (server/api) and the AI connector (server/routes/mcp).
 * Each takes the signed-in user's id and enforces the same rules whoever calls it.
 */

const minor = z.number().int('Amounts are whole paise/cents.');
const amount = minor
  .min(1, 'Enter an amount above zero.')
  .max(MAX_AMOUNT_MINOR, 'That amount is too large.');

export const ExpenseInput = z.object({
  /** Optional: an expense with no description is named after its kind. */
  description: z.string().trim().max(120, 'Keep it under 120 characters.').default(''),
  amountMinor: amount,
  category: z.enum(CATEGORIES, 'Pick a kind.'),
  paidBy: z.string().min(1),
  participantIds: z
    .array(z.string().min(1))
    .min(1, 'Pick who it’s split between.')
    .max(MAX_PEOPLE, `Split between up to ${MAX_PEOPLE} people.`),
  groupId: z.string().nullable(),
  fixedShares: z
    .record(z.string(), minor.min(0, 'Each exact amount must be zero or more.'))
    .optional(),
});
export type ExpenseInput = z.infer<typeof ExpenseInput>;

/** The rules an expense must satisfy, whoever is writing it: who may be in it, and the
 * shares always adding up to the amount. */
async function resolveExpense(me: string, input: ExpenseInput) {
  const participants = [...new Set(input.participantIds)];
  const everyone = new Set([input.paidBy, ...participants]);

  if (input.groupId) {
    const rows = await db
      .select({ userId: groupMember.userId })
      .from(groupMember)
      .where(
        and(eq(groupMember.groupId, input.groupId), inArray(groupMember.userId, [...everyone, me])),
      );
    const members = new Set(rows.map((r) => r.userId));
    if (!members.has(me)) throw apiError('not_found', 'That group doesn’t exist.');
    for (const id of everyone)
      if (!members.has(id)) throw apiError('invalid', 'Everyone must be in the group.');
  } else {
    const allowed = await connectedTo(db, me);
    allowed.add(me);
    for (const id of everyone)
      if (!allowed.has(id)) throw apiError('invalid', 'You can only split with your friends.');
    if (!everyone.has(me)) throw apiError('invalid', 'You need to be part of the expense.');
  }

  const fixed = input.fixedShares ?? {};
  for (const id of Object.keys(fixed))
    if (!participants.includes(id))
      throw apiError('invalid', 'Exact amounts are only for people in the split.');
  const split = splitWithFixed(input.amountMinor, participants, fixed);
  if (!split.ok)
    throw apiError(
      'invalid',
      split.reason === 'over'
        ? 'The exact amounts add up to more than the total.'
        : 'The exact amounts don’t add up to the total.',
    );
  return { participants, split };
}

/** Adds an expense; shares always add up to the amount. */
export async function addExpense(me: string, input: ExpenseInput): Promise<Expense> {
  const { split } = await resolveExpense(me, input);

  const id = newId('exp');
  const row = await db.transaction(async (tx) => {
    const inserted = await tx
      .insert(expense)
      .values({
        id,
        description: expenseName(input.description, input.category),
        amountMinor: input.amountMinor,
        category: input.category,
        paidBy: input.paidBy,
        groupId: input.groupId,
        createdBy: me,
      })
      .returning();
    await tx.insert(expenseSplit).values(split.splits.map((s) => ({ expenseId: id, ...s })));
    return one(inserted);
  });

  // Everyone the expense touches hears about it, except the one who added it.
  await notify(
    split.splits.map((s) => ({
      userId: s.userId,
      kind: 'expense' as const,
      actorId: me,
      groupId: row.groupId,
      expenseId: row.id,
      amountMinor: row.amountMinor,
    })),
  );

  return {
    id: row.id,
    description: row.description,
    amountMinor: row.amountMinor,
    category: input.category,
    paidBy: row.paidBy,
    splits: split.splits,
    groupId: row.groupId,
    createdBy: row.createdBy,
    createdAt: row.createdAt.toISOString(),
  };
}

/** Changes an expense in place: same rules as adding, only the one who added it may. */
export async function editExpense(me: string, id: string, input: ExpenseInput): Promise<Expense> {
  const [existing] = await db
    .select({ createdBy: expense.createdBy })
    .from(expense)
    .where(eq(expense.id, id));
  if (!existing) throw apiError('not_found', 'That expense is already gone.');
  if (existing.createdBy !== me)
    throw apiError('forbidden', 'Only the person who added it can change it.');

  const { split } = await resolveExpense(me, input);
  const row = await db.transaction(async (tx) => {
    const updated = await tx
      .update(expense)
      .set({
        description: expenseName(input.description, input.category),
        amountMinor: input.amountMinor,
        category: input.category,
        paidBy: input.paidBy,
        groupId: input.groupId,
      })
      .where(eq(expense.id, id))
      .returning();
    await tx.delete(expenseSplit).where(eq(expenseSplit.expenseId, id));
    await tx.insert(expenseSplit).values(split.splits.map((s) => ({ expenseId: id, ...s })));
    return one(updated);
  });

  await notify(
    split.splits.map((s) => ({
      userId: s.userId,
      kind: 'edit' as const,
      actorId: me,
      groupId: row.groupId,
      expenseId: row.id,
      amountMinor: row.amountMinor,
    })),
  );

  return {
    id: row.id,
    description: row.description,
    amountMinor: row.amountMinor,
    category: input.category,
    paidBy: row.paidBy,
    splits: split.splits,
    groupId: row.groupId,
    createdBy: row.createdBy,
    createdAt: row.createdAt.toISOString(),
  };
}

export const SettlementInput = z.object({
  withUserId: z.string().min(1),
  amountMinor: amount,
  direction: z.enum(['i_paid', 'they_paid']),
});
export type SettlementInput = z.infer<typeof SettlementInput>;

/** Records a repayment between `me` and someone they're connected to. */
export async function settleUp(me: string, input: SettlementInput): Promise<Settlement> {
  const { withUserId, amountMinor, direction } = input;
  if (!(await connectedTo(db, me)).has(withUserId))
    throw apiError('not_found', 'You can only settle up with your friends.');
  const row = one(
    await db
      .insert(settlement)
      .values({
        id: newId('stl'),
        fromId: direction === 'i_paid' ? me : withUserId,
        toId: direction === 'i_paid' ? withUserId : me,
        amountMinor,
        groupId: null,
        createdBy: me,
      })
      .returning(),
  );
  await notify([{ userId: withUserId, kind: 'settle', actorId: me, amountMinor }]);
  return {
    id: row.id,
    fromId: row.fromId,
    toId: row.toId,
    amountMinor: row.amountMinor,
    groupId: row.groupId,
    createdAt: row.createdAt.toISOString(),
  };
}

/** Deletes an expense; only the person who added it can. Returns what was deleted. */
export async function deleteExpense(
  me: string,
  id: string,
): Promise<{ description: string; amountMinor: number }> {
  const [row] = await db
    .select({
      createdBy: expense.createdBy,
      description: expense.description,
      amountMinor: expense.amountMinor,
      groupId: expense.groupId,
    })
    .from(expense)
    .where(eq(expense.id, id));
  if (!row) throw apiError('not_found', 'That expense is already gone.');
  if (row.createdBy !== me)
    throw apiError('forbidden', 'Only the person who added it can delete it.');
  const touched = await db
    .select({ userId: expenseSplit.userId })
    .from(expenseSplit)
    .where(eq(expenseSplit.expenseId, id));
  await db.delete(expense).where(eq(expense.id, id)); // splits cascade

  // The people it touched hear that it's gone, except the one who removed it. No link to keep:
  // the expense itself is deleted, so this one carries only the amount.
  await notify(
    touched.map((t) => ({
      userId: t.userId,
      kind: 'delete' as const,
      actorId: me,
      groupId: row.groupId,
      amountMinor: row.amountMinor,
    })),
  );
  return { description: row.description, amountMinor: row.amountMinor };
}
