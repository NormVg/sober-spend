import { and, eq } from 'drizzle-orm';

import { pairBalance } from '#domain/balances';
import { canChangeJoinSetting } from '#domain/joining';
import type { Group } from '#domain/types';

import { db } from '../db/client';
import { friendship, group, groupJoinRequest, groupMember, user } from '../db/schema';
import { apiError } from './errors';
import { orderedPair } from './graph';
import { groupWithMembers, loadLedger } from './ledger';
import { MAX_PEOPLE } from './limits';
import { notify } from './notifications';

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
    throw apiError('not_found', 'This person isn’t your friend anymore.');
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
  if (!g) throw apiError('not_found', 'You’re not in that group anymore.');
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

/**
 * Adds people straight into a group, no code to scan. The person adding must be in the group,
 * and everyone added must be connected to them (a friend, or someone they share a group with),
 * so nobody can pull a stranger in.
 */
export async function addGroupMembers(
  me: string,
  groupId: string,
  userIds: string[],
): Promise<Group> {
  const ledger = await loadLedger(me);
  const g = ledger.groups.find((x) => x.id === groupId);
  if (!g) throw apiError('not_found', 'You’re not in that group anymore.');

  const wanted = [...new Set(userIds)].filter((id) => id !== me);
  const connected = new Set(ledger.friendIds);
  const strangers = wanted.filter((id) => !connected.has(id));
  if (strangers.length > 0)
    throw apiError('forbidden', 'You can only add people you’re connected to.');

  const adding = wanted.filter((id) => !g.memberIds.includes(id));
  if (adding.length === 0) return g;
  if (g.memberIds.length + adding.length > MAX_PEOPLE)
    throw apiError('invalid', `A group can have up to ${MAX_PEOPLE} people.`);

  // Two people adding the same friend at once: the second is a no-op, not a 500.
  await db
    .insert(groupMember)
    .values(adding.map((userId) => ({ groupId: g.id, userId })))
    .onConflictDoNothing();
  await notify(
    adding.map((userId) => ({ userId, kind: 'member' as const, actorId: me, groupId: g.id })),
  );
  return (await groupWithMembers(g.id))!;
}

/** The group as it stands, if `me` is in it; the same 404 as every other group route if not. */
async function groupOfMine(me: string, groupId: string): Promise<Group> {
  const g = await groupWithMembers(groupId);
  if (!g || !g.memberIds.includes(me))
    throw apiError('not_found', 'You’re not in that group anymore.');
  return g;
}

const requestWhere = (groupId: string, userId: string) =>
  and(eq(groupJoinRequest.groupId, groupId), eq(groupJoinRequest.userId, userId));

/**
 * Lets in someone who asked to join. Anyone in the group may decide, the same trust as adding
 * people to it. They hear that they're in; the request goes.
 */
export async function acceptJoinRequest(
  me: string,
  groupId: string,
  userId: string,
): Promise<Group> {
  const g = await groupOfMine(me, groupId);
  // Someone else let them in a moment ago: nothing left to do.
  if (g.memberIds.includes(userId)) {
    await db.delete(groupJoinRequest).where(requestWhere(g.id, userId));
    return g;
  }
  const [waiting] = await db
    .select({ userId: groupJoinRequest.userId })
    .from(groupJoinRequest)
    .where(requestWhere(g.id, userId));
  if (!waiting) throw apiError('not_found', 'That request isn’t waiting anymore.');
  if (g.memberIds.length >= MAX_PEOPLE)
    throw apiError('invalid', `A group can have up to ${MAX_PEOPLE} people.`);

  await db.transaction(async (tx) => {
    await tx.insert(groupMember).values({ groupId: g.id, userId }).onConflictDoNothing();
    await tx.delete(groupJoinRequest).where(requestWhere(g.id, userId));
  });
  await notify([{ userId, kind: 'joined', actorId: me, groupId: g.id }]);
  return (await groupWithMembers(g.id))!;
}

/** Turns a request down, quietly: the person who asked isn't told. */
export async function declineJoinRequest(
  me: string,
  groupId: string,
  userId: string,
): Promise<void> {
  const g = await groupOfMine(me, groupId);
  await db.delete(groupJoinRequest).where(requestWhere(g.id, userId));
}

/**
 * Whether new people need someone to let them in. Turning it off lets no one in by itself:
 * requests already waiting stay until someone decides.
 */
export async function setAskBeforeJoin(
  me: string,
  groupId: string,
  askBeforeJoin: boolean,
): Promise<Group> {
  const g = await groupOfMine(me, groupId);
  if (!canChangeJoinSetting(g, me)) {
    const [maker] = await db.select({ name: user.name }).from(user).where(eq(user.id, g.createdBy));
    throw apiError(
      'forbidden',
      `Only ${maker?.name ?? 'the person who made the group'} can change this.`,
    );
  }
  await db.update(group).set({ askBeforeJoin }).where(eq(group.id, g.id));
  return { ...g, askBeforeJoin };
}

function pairWhere(a: string, b: string) {
  const { userA, userB } = orderedPair(a, b);
  return [eq(friendship.userA, userA), eq(friendship.userB, userB)];
}
