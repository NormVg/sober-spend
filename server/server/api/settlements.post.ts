import { z } from 'zod';

import type { Settlement } from '#domain/types';

import { db } from '../db/client';
import { settlement } from '../db/schema';
import { readInput } from '../lib/body';
import { newId } from '../lib/codes';
import { apiError, one } from '../lib/errors';
import { connectedTo } from '../lib/graph';
import { MAX_AMOUNT_MINOR } from '../lib/limits';
import { requireUserId } from '../lib/session';

const Input = z.object({
  withUserId: z.string().min(1),
  amountMinor: z
    .number()
    .int('Amounts are whole paise/cents.')
    .min(1, 'Enter an amount above zero.')
    .max(MAX_AMOUNT_MINOR, 'That amount is too large.'),
  direction: z.enum(['i_paid', 'they_paid']),
});

/** POST /api/settlements — record a repayment between you and a friend. */
export default defineEventHandler(async (event) => {
  const me = await requireUserId(event);
  const { withUserId, amountMinor, direction } = await readInput(event, Input);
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
  return {
    id: row.id,
    fromId: row.fromId,
    toId: row.toId,
    amountMinor: row.amountMinor,
    groupId: row.groupId,
    createdAt: row.createdAt.toISOString(),
  } satisfies Settlement;
});
