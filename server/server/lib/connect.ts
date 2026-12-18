import { and, count, eq, sql } from 'drizzle-orm';
import { z } from 'zod';

import type { ConnectPreview, Group, User } from '#domain/types';

import { db } from '../db/client';
import { friendship, group, groupJoinRequest, groupMember, user } from '../db/schema';
import { apiError } from './errors';
import { orderedPair } from './graph';
import { groupWithMembers, publicUserColumns, toUser } from './ledger';
import { MAX_PEOPLE } from './limits';
import { notify } from './notifications';

/** A friend's (U-…) or a group's (G-…) code, typed in any case, with spaces around it. */
export const Code = z
  .string()
  .trim()
  .toUpperCase()
  .regex(/^[UG]-[A-Z0-9]{4,12}$/, 'That doesn’t look like a Sober Spend code.');

/** How many faces a group's preview shows to someone who isn't in it. */
const PREVIEW_PEOPLE = 3;

const notFound = (code: string) =>
  code.startsWith('U-')
    ? apiError('not_found', `No one has the code ${code}. Check it and try again.`)
    : apiError('not_found', `No group uses the code ${code}. Check it and try again.`);

async function personByCode(me: string, code: string) {
  const [found] = await db.select(publicUserColumns).from(user).where(eq(user.code, code));
  if (!found) throw notFound(code);
  if (found.id === me) throw apiError('invalid', 'That’s your own code.');
  return found;
}

async function groupByCode(code: string) {
  const [row] = await db
    .select({ id: group.id, name: group.name, askBeforeJoin: group.askBeforeJoin })
    .from(group)
    .where(eq(group.inviteCode, code));
  if (!row) throw notFound(code);
  return row;
}

/**
 * What a code leads to, changing nothing: the person, or the group's name and a few faces.
 * Someone outside a group learns its name, its size and three members' names and photos —
 * what the person who shared the code shows them anyway — never an id.
 */
export async function previewCode(me: string, code: string): Promise<ConnectPreview> {
  if (code.startsWith('U-')) {
    const friend = await personByCode(me, code);
    const [pair] = await db
      .select({ a: friendship.userA })
      .from(friendship)
      .where(
        and(
          eq(friendship.userA, orderedPair(me, friend.id).userA),
          eq(friendship.userB, orderedPair(me, friend.id).userB),
        ),
      );
    return { kind: 'friend', user: toUser(friend), already: !!pair };
  }

  const g = await groupByCode(code);
  const [members, [request]] = await Promise.all([
    db
      .select({ id: user.id, name: user.name, image: user.image })
      .from(groupMember)
      .innerJoin(user, eq(user.id, groupMember.userId))
      .where(eq(groupMember.groupId, g.id))
      .orderBy(groupMember.joinedAt),
    db
      .select({ at: groupJoinRequest.createdAt })
      .from(groupJoinRequest)
      .where(and(eq(groupJoinRequest.groupId, g.id), eq(groupJoinRequest.userId, me))),
  ]);
  const already = members.some((m) => m.id === me);
  return {
    kind: 'group',
    group: {
      name: g.name,
      memberCount: members.length,
      people: members
        .filter((m) => m.id !== me)
        .slice(0, PREVIEW_PEOPLE)
        .map((m) => ({ name: m.name, image: m.image ?? null })),
    },
    already,
    askFirst: g.askBeforeJoin,
    requested: !already && !!request,
  };
}

export type ConnectOutcome =
  | { kind: 'friend'; user: User }
  | { kind: 'group'; group: Group }
  | { kind: 'request'; group: { name: string } };

/**
 * A code, acted on: add the friend (U-…) or join the group (G-…). A group that asks first
 * takes a request instead, from apps that know to send one (`request: true`); older apps get a
 * sentence saying why, which they show as-is.
 */
export async function connectCode(
  me: string,
  code: string,
  { request = false }: { request?: boolean } = {},
): Promise<ConnectOutcome> {
  if (code.startsWith('U-')) {
    const friend = await personByCode(me, code);
    await db.insert(friendship).values(orderedPair(me, friend.id)).onConflictDoNothing();
    return { kind: 'friend', user: toUser(friend) };
  }

  const g = await groupByCode(code);
  const [members] = await db
    .select({
      all: count(),
      mine: sql<number>`count(*) filter (where ${groupMember.userId} = ${me})::int`,
    })
    .from(groupMember)
    .where(eq(groupMember.groupId, g.id));
  const mine = !!members?.mine;
  // The same cap as making a group or adding people to one; already in it, joining is a no-op.
  if (members && !mine && members.all >= MAX_PEOPLE)
    throw apiError('invalid', `A group can have up to ${MAX_PEOPLE} people.`);

  if (g.askBeforeJoin && !mine) {
    if (!request)
      throw apiError(
        'invalid',
        `${g.name} asks before people join. Update Sober Spend to send a request.`,
      );
    const added = await db
      .insert(groupJoinRequest)
      .values({ groupId: g.id, userId: me })
      .onConflictDoNothing()
      .returning({ userId: groupJoinRequest.userId });
    // Asking twice is one request, and the group hears about it once.
    if (added.length > 0) {
      const everyone = await db
        .select({ userId: groupMember.userId })
        .from(groupMember)
        .where(eq(groupMember.groupId, g.id));
      await notify(
        everyone.map((m) => ({
          userId: m.userId,
          kind: 'request' as const,
          actorId: me,
          groupId: g.id,
        })),
      );
    }
    return { kind: 'request', group: { name: g.name } };
  }

  await db.insert(groupMember).values({ groupId: g.id, userId: me }).onConflictDoNothing();
  // In now: any request they had waiting is answered.
  await db
    .delete(groupJoinRequest)
    .where(and(eq(groupJoinRequest.groupId, g.id), eq(groupJoinRequest.userId, me)));
  return { kind: 'group', group: (await groupWithMembers(g.id))! };
}
