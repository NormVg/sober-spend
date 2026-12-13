import { and, eq } from 'drizzle-orm';

import { pairBalance } from '#domain/balances';

import { db } from '../db/client';
import { friendship, group, groupMember } from '../db/schema';
import { apiError } from './errors';
import { orderedPair } from './graph';
import { loadLedger } from './ledger';

/**
 * Ending a connection. Nothing ends while money is open between you and anyone it involves.
 * Balances are person-wise (a payment recorded with Settle up counts across every group), so
 * the test is your overall balance with each person, not a group's own column. History stays:
 * past expenses and payments keep counting in everyone's balances.
 */

/** Removes a direct friend, once you're settled up with them overall. */
export async function removeFriend(me: string, friendId: string): Promise<{ name: string }> {
  const ledger = await loadLedger(me);
  const friend = ledger.users[friendId];
  if (!friend || !ledger.directFriendIds.includes(friendId))
    throw apiError('not_found', 'They’re not in your friends any more.');
  if (pairBalance(me, friendId, ledger.expenses, ledger.settlements).totalMinor !== 0)
    throw apiError('conflict', `Settle up with ${friend.name} first.`);
  await db.delete(friendship).where(and(...pairWhere(me, friendId)));
  return { name: friend.name };
}

/** Leaves a group, once you're settled up with everyone in it. The last one out deletes it. */
export async function leaveGroup(
  me: string,
  groupId: string,
): Promise<{ name: string; deleted: boolean }> {
  const ledger = await loadLedger(me);
  const g = ledger.groups.find((x) => x.id === groupId);
  if (!g) throw apiError('not_found', 'You’re not in that group any more.');
  const open = g.memberIds.filter(
    (id) => id !== me && pairBalance(me, id, ledger.expenses, ledger.settlements).totalMinor !== 0,
  );
  if (open.length > 0)
    throw apiError(
      'conflict',
      `Settle up with ${open.map((id) => ledger.users[id]?.name ?? 'someone').join(', ')} before you leave ${g.name}.`,
    );
  const deleted = g.memberIds.length <= 1;
  if (deleted)
    await db.delete(group).where(eq(group.id, g.id)); // members and history cascade
  else
    await db
      .delete(groupMember)
      .where(and(eq(groupMember.groupId, g.id), eq(groupMember.userId, me)));
  return { name: g.name, deleted };
}

function pairWhere(a: string, b: string) {
  const { userA, userB } = orderedPair(a, b);
  return [eq(friendship.userA, userA), eq(friendship.userB, userB)];
}
