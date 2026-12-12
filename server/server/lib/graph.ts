import { eq, inArray, or } from 'drizzle-orm';

import type { Db } from '../db/client';
import { friendship, groupMember } from '../db/schema';

type Tx = Pick<Db, 'select'>;

/** Stored once per pair, smallest id first (the table checks it). */
export function orderedPair(a: string, b: string) {
  return a < b ? { userA: a, userB: b } : { userA: b, userB: a };
}

export async function friendIds(db: Tx, me: string): Promise<Set<string>> {
  const rows = await db
    .select()
    .from(friendship)
    .where(or(eq(friendship.userA, me), eq(friendship.userB, me)));
  return new Set(rows.map((r) => (r.userA === me ? r.userB : r.userA)));
}

/** Direct friends plus everyone who shares a group with `me` (not including `me`). */
export async function connectedTo(db: Tx, me: string): Promise<Set<string>> {
  const out = await friendIds(db, me);
  const mine = db
    .select({ groupId: groupMember.groupId })
    .from(groupMember)
    .where(eq(groupMember.userId, me));
  const rows = await db
    .select({ userId: groupMember.userId })
    .from(groupMember)
    .where(inArray(groupMember.groupId, mine));
  for (const r of rows) out.add(r.userId);
  out.delete(me);
  return out;
}
