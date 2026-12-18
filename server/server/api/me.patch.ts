import { eq } from 'drizzle-orm';
import { z } from 'zod';

import { normalizeUpiId } from '#domain/upi';

import { db } from '../db/client';
import { user } from '../db/schema';
import { readInput } from '../lib/body';
import { one } from '../lib/errors';
import { toUser } from '../lib/ledger';
import { requireUserId } from '../lib/session';

/**
 * Either field may be sent alone: older apps send only `name`. An empty UPI ID removes it.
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
  })
  .refine((input) => input.name !== undefined || input.upiId !== undefined, {
    message: 'Nothing to change.',
  });

/** PATCH /api/me — change the name friends see, and the UPI ID they pay you at. */
export default defineEventHandler(async (event) => {
  const me = await requireUserId(event);
  const { name, upiId } = await readInput(event, Input);
  const row = one(
    await db
      .update(user)
      .set({ ...(name !== undefined && { name }), ...(upiId !== undefined && { upiId }) })
      .where(eq(user.id, me))
      .returning({
        id: user.id,
        name: user.name,
        code: user.code,
        image: user.image,
        upiId: user.upiId,
      }),
  );
  return toUser(row);
});
