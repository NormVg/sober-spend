import { randomBytes, randomUUID } from 'node:crypto';

import { inArray, type Column } from 'drizzle-orm';

import { db } from '../server/db/client';
import {
  expense,
  friendship,
  group,
  groupMember,
  rateLimit,
  settlement,
  user,
} from '../server/db/schema';
import { newId, shareCode } from '../server/lib/codes';
import { orderedPair } from '../server/lib/graph';
import { LIMITS } from '../server/lib/rate-limit';

/**
 * Seeds people, friendships and groups for one test file, every id unique to this run, and
 * removes all of it afterwards. Users cascade to friendships, memberships and notifications;
 * expenses, settlements and groups reference users without cascading, so they go first.
 */
export function seeder() {
  const run = randomBytes(4).toString('hex');
  const userIds: string[] = [];
  const groupIds: string[] = [];

  return {
    async person(name: string) {
      const id = `test_${run}_${randomUUID().slice(0, 8)}`;
      await db.insert(user).values({
        id,
        name,
        email: `${id}@example.test`,
        code: shareCode('U'),
      });
      userIds.push(id);
      return id;
    },

    async friends(a: string, b: string) {
      await db.insert(friendship).values(orderedPair(a, b));
    },

    async group(name: string, createdBy: string, memberIds: string[]) {
      const id = newId('grp');
      await db.insert(group).values({ id, name, inviteCode: shareCode('G'), createdBy });
      await db.insert(groupMember).values(memberIds.map((userId) => ({ groupId: id, userId })));
      groupIds.push(id);
      return id;
    },

    async cleanup() {
      if (userIds.length === 0) return;
      const involves = (column: Column) => inArray(column, userIds);
      await db.delete(settlement).where(involves(settlement.fromId));
      await db.delete(settlement).where(involves(settlement.toId));
      await db.delete(expense).where(involves(expense.createdBy));
      await db.delete(expense).where(involves(expense.paidBy));
      if (groupIds.length) await db.delete(group).where(inArray(group.id, groupIds));
      await db.delete(group).where(involves(group.createdBy));
      await db.delete(user).where(inArray(user.id, userIds));
      // Rate-limit counters are keyed by text, not tied to the user row.
      const keys = userIds.flatMap((id) => Object.keys(LIMITS).map((a) => `app:${a}:${id}`));
      await db.delete(rateLimit).where(inArray(rateLimit.key, keys));
    },
  };
}
