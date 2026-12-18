import { z } from 'zod';

import { db } from '../db/client';
import { group, groupMember } from '../db/schema';
import { readInput } from '../lib/body';
import { newId, shareCode } from '../lib/codes';
import { connectedTo } from '../lib/graph';
import { groupWithMembers } from '../lib/ledger';
import { MAX_PEOPLE } from '../lib/limits';
import { limit } from '../lib/rate-limit';
import { requireUserId } from '../lib/session';

const Input = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Give the group a name.')
    .max(60, 'Keep the name under 60 characters.'),
  memberIds: z.array(z.string()).max(MAX_PEOPLE, `A group can have up to ${MAX_PEOPLE} people.`),
});

/** POST /api/groups — a new group with you and any of your friends in it. */
export default defineEventHandler(async (event) => {
  const me = await requireUserId(event);
  const { name, memberIds } = await readInput(event, Input);
  await limit('write', me, event);
  const friends = await connectedTo(db, me);
  const members = [me, ...new Set(memberIds.filter((id) => id !== me && friends.has(id)))];

  const id = newId('grp');
  await db.transaction(async (tx) => {
    await tx.insert(group).values({ id, name, inviteCode: shareCode('G'), createdBy: me });
    await tx.insert(groupMember).values(members.map((userId) => ({ groupId: id, userId })));
  });
  return (await groupWithMembers(id))!;
});
