import { eq } from 'drizzle-orm';
import { z } from 'zod';

import { db } from '../db/client';
import { user } from '../db/schema';
import { readInput } from '../lib/body';
import { one } from '../lib/errors';
import { toUser } from '../lib/ledger';
import { requireUserId } from '../lib/session';

const Input = z.object({
  name: z.string().trim().min(1, 'Enter your name.').max(40, 'Keep your name under 40 characters.'),
});

/** PATCH /api/me — change the name friends see. */
export default defineEventHandler(async (event) => {
  const me = await requireUserId(event);
  const { name } = await readInput(event, Input);
  const row = one(
    await db
      .update(user)
      .set({ name })
      .where(eq(user.id, me))
      .returning({ id: user.id, name: user.name, code: user.code, image: user.image }),
  );
  return toUser(row);
});
