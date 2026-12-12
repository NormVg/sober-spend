import { and, eq, inArray } from 'drizzle-orm';
import { z } from 'zod';

import { splitWithFixed } from '#domain/balances';
import { CATEGORIES, type Expense } from '#domain/types';

import { db } from '../db/client';
import { expense, expenseSplit, groupMember } from '../db/schema';
import { readInput } from '../lib/body';
import { newId } from '../lib/codes';
import { apiError, one } from '../lib/errors';
import { connectedTo } from '../lib/graph';
import { MAX_AMOUNT_MINOR, MAX_PEOPLE } from '../lib/limits';
import { requireUserId } from '../lib/session';

const minor = z.number().int('Amounts are whole paise/cents.');

const Input = z.object({
  description: z
    .string()
    .trim()
    .min(1, 'Say what it was for.')
    .max(120, 'Keep it under 120 characters.'),
  amountMinor: minor
    .min(1, 'Enter an amount above zero.')
    .max(MAX_AMOUNT_MINOR, 'That amount is too large.'),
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

/** POST /api/expenses — add an expense; shares always add up to the amount. */
export default defineEventHandler(async (event) => {
  const me = await requireUserId(event);
  const input = await readInput(event, Input);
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

  const id = newId('exp');
  const row = await db.transaction(async (tx) => {
    const inserted = await tx
      .insert(expense)
      .values({
        id,
        description: input.description,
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
  } satisfies Expense;
});
