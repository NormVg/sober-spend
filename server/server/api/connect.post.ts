import { eq } from 'drizzle-orm';
import { z } from 'zod';

import { db } from '../db/client';
import { friendship, group, groupMember, user } from '../db/schema';
import { readInput } from '../lib/body';
import { apiError } from '../lib/errors';
import { orderedPair } from '../lib/graph';
import { groupWithMembers, toUser } from '../lib/ledger';
import { requireUserId } from '../lib/session';

const Input = z.object({
  code: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[UG]-[A-Z0-9]{4,12}$/, 'That doesn’t look like a Sober Spend code.'),
});

/** POST /api/connect — a scanned or typed code: add a friend (U-…) or join a group (G-…). */
export default defineEventHandler(async (event) => {
  const me = await requireUserId(event);
  const { code } = await readInput(event, Input);

  if (code.startsWith('U-')) {
    const [friend] = await db
      .select({
        id: user.id,
        name: user.name,
        code: user.code,
        image: user.image,
        upiId: user.upiId,
      })
      .from(user)
      .where(eq(user.code, code));
    if (!friend)
      throw apiError('not_found', `No one has the code ${code}. Check it and try again.`);
    if (friend.id === me) throw apiError('invalid', 'That’s your own code.');
    await db.insert(friendship).values(orderedPair(me, friend.id)).onConflictDoNothing();
    return { kind: 'friend' as const, user: toUser(friend) };
  }

  const [row] = await db.select({ id: group.id }).from(group).where(eq(group.inviteCode, code));
  if (!row) throw apiError('not_found', `No group uses the code ${code}. Check it and try again.`);
  await db.insert(groupMember).values({ groupId: row.id, userId: me }).onConflictDoNothing();
  return { kind: 'group' as const, group: (await groupWithMembers(row.id))! };
});
