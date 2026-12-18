import { eq } from 'drizzle-orm';
import { z } from 'zod';

import { normalizeUpiId } from '#domain/upi';

import { db } from '../db/client';
import { user } from '../db/schema';
import { readInput } from '../lib/body';
import { one } from '../lib/errors';
import { toMe } from '../lib/ledger';
import { requireUserId } from '../lib/session';

/** The largest monthly budget: 1 crore (₹1,00,00,000), in minor units. */
const MAX_BUDGET_MINOR = 10_000_000_00;
const budgetMessage = 'Enter a monthly budget between 1 and 1,00,00,000.';

/**
 * Any field may be sent alone: older apps send only `name`. An empty UPI ID removes it, and
 * so does a null budget.
 */
const Input = z
  .object({
    name: z
      .string()
      .trim()
      .min(1, 'Enter your name.')
      .max(40, 'Keep your name under 40 characters.')
      .optional(),
    upiId: z
      .string()
      .max(320)
      .nullable()
      .optional()
      .transform((value, ctx) => {
        if (value === undefined) return undefined;
        if (value === null || value.trim() === '') return null;
        const id = normalizeUpiId(value);
        if (!id) {
          ctx.addIssue({
            code: 'custom',
            message: 'Enter a UPI ID like name@bank — it’s in your UPI app’s profile.',
          });
          return z.NEVER;
        }
        return id;
      }),
    monthlyBudgetMinor: z
      .number({ error: budgetMessage })
      .int(budgetMessage)
      .min(100, budgetMessage)
      .max(MAX_BUDGET_MINOR, budgetMessage)
      .nullable()
      .optional(),
  })
  .refine(
    (input) =>
      input.name !== undefined ||
      input.upiId !== undefined ||
      input.monthlyBudgetMinor !== undefined,
    { message: 'Nothing to change.' },
  );

/**
 * PATCH /api/me — change the name friends see, the UPI ID they pay you at, and your monthly
 * budget (yours alone: friends never see it).
 */
export default defineEventHandler(async (event) => {
  const me = await requireUserId(event);
  const { name, upiId, monthlyBudgetMinor } = await readInput(event, Input);
  const row = one(
    await db
      .update(user)
      .set({
        ...(name !== undefined && { name }),
        ...(upiId !== undefined && { upiId }),
        ...(monthlyBudgetMinor !== undefined && { monthlyBudgetMinor }),
      })
      .where(eq(user.id, me))
      .returning({
        id: user.id,
        name: user.name,
        code: user.code,
        image: user.image,
        upiId: user.upiId,
        monthlyBudgetMinor: user.monthlyBudgetMinor,
      }),
  );
  return toMe(row);
});
