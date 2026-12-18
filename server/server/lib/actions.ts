import { and, eq, inArray } from 'drizzle-orm';
import { z } from 'zod';

import { splitWithFixed } from '#domain/balances';
import { CATEGORIES, expenseName, type Expense, type Settlement } from '#domain/types';

import { db } from '../db/client';
import { expense, expenseSplit, groupMember, settlement } from '../db/schema';
import { newId } from './codes';
import { apiError, one } from './errors';
import { connectedTo } from './graph';
import { toExpense, toSettlement } from './ledger';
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
    if (!members.has(me)) throw apiError('not_found', 'You’re not in that group anymore.');
    for (const id of everyone)
      if (!members.has(id))
        throw apiError('invalid', 'Everyone in the split must be in the group.');
  } else {
    const allowed = await connectedTo(db, me);
    allowed.add(me);
    for (const id of everyone)
      if (!allowed.has(id))
        throw apiError('invalid', 'You can only split with people you’re connected to.');
    if (!everyone.has(me)) throw apiError('invalid', 'Add yourself as the payer or to the split.');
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
  await notifySplit('expense', me, row, split.splits);
  return toExpense(row, split.splits);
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

  await notifySplit('edit', me, row, split.splits);
  return toExpense(row, split.splits);
}

/** Tells everyone in a split what happened to it (`notify` leaves out whoever did it). */
function notifySplit(
  kind: 'expense' | 'edit',
  me: string,
  row: { id: string; groupId: string | null; amountMinor: number },
  splits: Expense['splits'],
) {
  return notify(
    splits.map((s) => ({
      userId: s.userId,
      kind,
      actorId: me,
      groupId: row.groupId,
      expenseId: row.id,
      amountMinor: row.amountMinor,
    })),
  );
}

/** What money given or got was for: trimmed, up to 80 characters, empty is none. */
export const PaymentNote = z
  .string()
  .trim()
  .max(80, 'Keep the note under 80 characters.')
  .nullish()
  .transform((v) => v || null);

export const SettlementInput = z.object({
  withUserId: z.string().min(1),
  amountMinor: amount,
  direction: z.enum(['i_paid', 'they_paid']),
  note: PaymentNote,
});
export type SettlementInput = z.input<typeof SettlementInput>;

/**
 * Records money that changed hands between `me` and someone they're connected to: paid back,
 * or lent. It moves what's owed between them and is never spending.
 */
export async function settleUp(me: string, input: SettlementInput): Promise<Settlement> {
  const { withUserId, amountMinor, direction } = input;
  const note = PaymentNote.parse(input.note);
  if (!(await connectedTo(db, me)).has(withUserId))
    throw apiError('not_found', 'You can only settle up with people you’re connected to.');
  const row = one(
    await db
      .insert(settlement)
      .values({
        id: newId('stl'),
        fromId: direction === 'i_paid' ? me : withUserId,
        toId: direction === 'i_paid' ? withUserId : me,
        amountMinor,
        groupId: null,
        note,
        createdBy: me,
      })
      .returning(),
  );
  await notify([{ userId: withUserId, kind: 'settle', actorId: me, amountMinor }]);
  return toSettlement(row);
}

/**
 * Turns an expense that was really money changing hands (a loan, a repayment) into what it
 * was: money given. Only for an expense I added between exactly two people, where one paid and
 * the other's share is the whole amount. In one transaction the expense goes and a payment
 * from the payer to the other takes its place, for the same amount, in the same group, on the
 * same date, noted with the expense's description. Every balance stays exactly as it was; only
 * spending changes.
 */
export async function expenseToPayment(me: string, id: string): Promise<Settlement> {
  const row = await db.transaction(async (tx) => {
    const [found] = await tx.select().from(expense).where(eq(expense.id, id)).for('update');
    if (!found) throw apiError('not_found', 'That expense is already gone.');
    if (found.createdBy !== me)
      throw apiError('forbidden', 'Only the person who added it can change it.');
    const splits = await tx.select().from(expenseSplit).where(eq(expenseSplit.expenseId, id));

    const people = new Set([found.paidBy, ...splits.map((s) => s.userId)]);
    const other = [...people].find((p) => p !== found.paidBy);
    const otherShare = splits.find((s) => s.userId === other)?.shareMinor ?? 0;
    if (people.size !== 2 || !other || !people.has(me) || otherShare !== found.amountMinor)
      throw apiError(
        'invalid',
        'Only an expense between two people, where one paid it all for the other, can be money given.',
      );

    await tx.delete(expense).where(eq(expense.id, id)); // splits cascade
    return one(
      await tx
        .insert(settlement)
        .values({
          id: newId('stl'),
          fromId: found.paidBy,
          toId: other,
          amountMinor: found.amountMinor,
          groupId: found.groupId,
          note: PaymentNote.parse(found.description.slice(0, 80)),
          createdBy: me,
          createdAt: found.createdAt,
        })
        .returning(),
    );
  });

  const otherId = row.fromId === me ? row.toId : row.fromId;
  await notify([
    {
      userId: otherId,
      kind: 'settle',
      actorId: me,
      groupId: row.groupId,
      amountMinor: row.amountMinor,
    },
  ]);
  return toSettlement(row);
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
