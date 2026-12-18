import { eq } from 'drizzle-orm';
import { afterAll, describe, expect, it } from 'vitest';

import { db, sql } from '../../server/db/client';
import { group, groupMember, user } from '../../server/db/schema';
import { connectCode, previewCode } from '../../server/lib/connect';
import { loadLedger } from '../../server/lib/ledger';
import { MAX_PEOPLE } from '../../server/lib/limits';
import {
  acceptJoinRequest,
  declineJoinRequest,
  leaveGroup,
  setAskBeforeJoin,
} from '../../server/lib/membership';
import { notificationsFor } from '../../server/lib/notifications';
import { seeder } from '../seed';

const seed = seeder();

afterAll(async () => {
  await seed.cleanup();
  await sql.end();
});

const refusal = (code: string, message: string) => ({ data: { code, message } });

async function codeOf(userId: string) {
  const [row] = await db.select({ code: user.code }).from(user).where(eq(user.id, userId));
  return row!.code!;
}

async function inviteOf(groupId: string) {
  const [row] = await db
    .select({ code: group.inviteCode })
    .from(group)
    .where(eq(group.id, groupId));
  return row!.code;
}

/** Asha made the Goa trip with Chirag in it; Vishnu, a stranger, has its code. */
async function world({ askFirst = false } = {}) {
  const asha = await seed.person('Asha Rao');
  const chirag = await seed.person('Chirag Iyer');
  const vishnu = await seed.person('Vishnu Menon');
  const trip = await seed.group('Goa trip', asha, [asha, chirag]);
  if (askFirst) await db.update(group).set({ askBeforeJoin: true }).where(eq(group.id, trip));
  return { asha, chirag, vishnu, trip, code: await inviteOf(trip) };
}

async function memberIds(me: string, groupId: string) {
  return (await loadLedger(me)).groups.find((g) => g.id === groupId)?.memberIds ?? [];
}

describe('seeing a code before connecting', () => {
  it('shows the person behind a friend code, and whether you are friends already', async () => {
    const { asha, vishnu } = await world();
    const code = await codeOf(asha);
    await expect(previewCode(vishnu, code)).resolves.toMatchObject({
      kind: 'friend',
      user: { id: asha, name: 'Asha Rao' },
      already: false,
    });
    // Looking changes nothing.
    expect((await loadLedger(vishnu)).directFriendIds).toEqual([]);
    await connectCode(vishnu, code);
    await expect(previewCode(vishnu, code)).resolves.toMatchObject({ already: true });
  });

  it('refuses your own code and a code no one has', async () => {
    const { asha } = await world();
    await expect(previewCode(asha, await codeOf(asha))).rejects.toMatchObject(
      refusal('invalid', 'That’s your own code.'),
    );
    await expect(previewCode(asha, 'U-NOONE22')).rejects.toMatchObject(
      refusal('not_found', 'No one has the code U-NOONE22. Check it and try again.'),
    );
    await expect(previewCode(asha, 'G-NOONE22')).rejects.toMatchObject(
      refusal('not_found', 'No group uses the code G-NOONE22. Check it and try again.'),
    );
  });

  it('shows a group’s name, size and a few faces, never an id', async () => {
    const { asha, chirag, vishnu, trip, code } = await world();
    const preview = await previewCode(vishnu, code);
    expect(preview).toEqual({
      kind: 'group',
      group: {
        name: 'Goa trip',
        memberCount: 2,
        people: [
          { name: 'Asha Rao', image: null },
          { name: 'Chirag Iyer', image: null },
        ],
      },
      already: false,
      askFirst: false,
      requested: false,
    });
    const text = JSON.stringify(preview);
    for (const id of [trip, asha, chirag]) expect(text).not.toContain(id);
    // Looking doesn't join.
    expect(await memberIds(asha, trip)).not.toContain(vishnu);
  });

  it('says when you are in the group already', async () => {
    const { asha, code } = await world();
    await expect(previewCode(asha, code)).resolves.toMatchObject({
      already: true,
      requested: false,
    });
  });

  it('says when the group asks first, and when you have asked', async () => {
    const { vishnu, code } = await world({ askFirst: true });
    await expect(previewCode(vishnu, code)).resolves.toMatchObject({
      askFirst: true,
      requested: false,
    });
    await connectCode(vishnu, code, { request: true });
    await expect(previewCode(vishnu, code)).resolves.toMatchObject({
      askFirst: true,
      requested: true,
      already: false,
    });
  });
});

describe('groups that ask before people join', () => {
  it('tells apps that cannot send a request to update, naming the group', async () => {
    const { vishnu, code } = await world({ askFirst: true });
    await expect(connectCode(vishnu, code)).rejects.toMatchObject(
      refusal('invalid', 'Goa trip asks before people join. Update Sober Spend to send a request.'),
    );
  });

  it('joins at once when the switch is off, whatever the app sends', async () => {
    const { asha, vishnu, trip, code } = await world();
    await expect(connectCode(vishnu, code)).resolves.toMatchObject({
      kind: 'group',
      group: { id: trip },
    });
    expect(await memberIds(asha, trip)).toContain(vishnu);
    const other = await world();
    await expect(connectCode(vishnu, other.code, { request: true })).resolves.toMatchObject({
      kind: 'group',
    });
  });

  it('takes a request, tells everyone in the group once, and lets them in on accept', async () => {
    const { asha, chirag, vishnu, trip, code } = await world({ askFirst: true });
    await expect(connectCode(vishnu, code, { request: true })).resolves.toEqual({
      kind: 'request',
      group: { name: 'Goa trip' },
    });
    // Asking twice is still one request, heard once.
    await connectCode(vishnu, code, { request: true });
    expect(await memberIds(asha, trip)).not.toContain(vishnu);

    for (const member of [asha, chirag]) {
      const { notifications } = await notificationsFor(member, { allKinds: true });
      expect(notifications).toMatchObject([{ kind: 'request', actorId: vishnu, groupId: trip }]);
      // Apps that don't know the kind never see it, nor count it.
      expect(await notificationsFor(member)).toEqual({ notifications: [], unread: 0 });
    }
    const ledger = await loadLedger(chirag);
    expect(ledger.joinRequests).toMatchObject([
      { groupId: trip, user: { id: vishnu, name: 'Vishnu Menon' } },
    ]);
    expect(ledger.groups.find((g) => g.id === trip)?.askBeforeJoin).toBe(true);
    // The person asking doesn't see the group, or the request, as if they were in it.
    expect((await loadLedger(vishnu)).groups).toEqual([]);
    expect((await loadLedger(vishnu)).joinRequests).toEqual([]);

    const g = await acceptJoinRequest(chirag, trip, vishnu);
    expect(g.memberIds).toContain(vishnu);
    expect((await loadLedger(asha)).joinRequests).toEqual([]);
    const heard = await notificationsFor(vishnu, { allKinds: true });
    expect(heard.notifications).toMatchObject([{ kind: 'joined', actorId: chirag, groupId: trip }]);
    await expect(previewCode(vishnu, code)).resolves.toMatchObject({
      already: true,
      requested: false,
    });
    // Two people letting them in at once: the second is a no-op.
    await expect(acceptJoinRequest(asha, trip, vishnu)).resolves.toMatchObject({ id: trip });
  });

  it('declines quietly', async () => {
    const { asha, vishnu, trip, code } = await world({ askFirst: true });
    await connectCode(vishnu, code, { request: true });
    await declineJoinRequest(asha, trip, vishnu);
    expect((await loadLedger(asha)).joinRequests).toEqual([]);
    expect(await memberIds(asha, trip)).not.toContain(vishnu);
    expect((await notificationsFor(vishnu, { allKinds: true })).notifications).toEqual([]);
    await expect(acceptJoinRequest(asha, trip, vishnu)).rejects.toMatchObject(
      refusal('not_found', 'That request isn’t waiting anymore.'),
    );
    // They may ask again.
    await expect(previewCode(vishnu, code)).resolves.toMatchObject({ requested: false });
  });

  it('lets only people in the group decide', async () => {
    const { vishnu, trip, code } = await world({ askFirst: true });
    const stranger = await seed.person('Dev Menon');
    await connectCode(vishnu, code, { request: true });
    const notIn = refusal('not_found', 'You’re not in that group anymore.');
    await expect(acceptJoinRequest(stranger, trip, vishnu)).rejects.toMatchObject(notIn);
    await expect(declineJoinRequest(stranger, trip, vishnu)).rejects.toMatchObject(notIn);
    // The one asking can't let themselves in either.
    await expect(acceptJoinRequest(vishnu, trip, vishnu)).rejects.toMatchObject(notIn);
    await expect(previewCode(vishnu, code)).resolves.toMatchObject({ requested: true });
  });

  it('keeps to the size limit when letting someone in', async () => {
    const asha = await seed.person('Asha Rao');
    const others = await Promise.all(
      Array.from({ length: MAX_PEOPLE - 1 }, (_, i) => seed.person(`Friend ${i + 1}`)),
    );
    const vishnu = await seed.person('Vishnu Menon');
    const trip = await seed.group('Big trip', asha, [asha]);
    const code = await inviteOf(trip);
    await db.update(group).set({ askBeforeJoin: true }).where(eq(group.id, trip));
    await connectCode(vishnu, code, { request: true });
    await db.insert(groupMember).values(others.map((userId) => ({ groupId: trip, userId })));
    await expect(acceptJoinRequest(asha, trip, vishnu)).rejects.toMatchObject(
      refusal('invalid', `A group can have up to ${MAX_PEOPLE} people.`),
    );
    expect(await memberIds(asha, trip)).toHaveLength(MAX_PEOPLE);
  });
});

describe('the ask-first switch', () => {
  it('only the person who made the group changes it', async () => {
    const { asha, chirag, trip } = await world();
    await expect(setAskBeforeJoin(chirag, trip, true)).rejects.toMatchObject(
      refusal('forbidden', 'Only Asha Rao can change this.'),
    );
    await expect(setAskBeforeJoin(asha, trip, true)).resolves.toMatchObject({
      askBeforeJoin: true,
    });
    expect((await loadLedger(chirag)).groups.find((g) => g.id === trip)?.askBeforeJoin).toBe(true);
  });

  it('passes to everyone in the group once its maker has gone', async () => {
    const { asha, chirag, trip } = await world();
    await leaveGroup(asha, trip);
    await expect(setAskBeforeJoin(chirag, trip, true)).resolves.toMatchObject({
      askBeforeJoin: true,
    });
  });

  it('is not for people outside the group', async () => {
    const { vishnu, trip } = await world();
    await expect(setAskBeforeJoin(vishnu, trip, true)).rejects.toMatchObject(
      refusal('not_found', 'You’re not in that group anymore.'),
    );
  });

  it('turning it off lets no one in by itself', async () => {
    const { asha, vishnu, trip, code } = await world({ askFirst: true });
    await connectCode(vishnu, code, { request: true });
    await setAskBeforeJoin(asha, trip, false);
    expect(await memberIds(asha, trip)).not.toContain(vishnu);
    expect((await loadLedger(asha)).joinRequests).toHaveLength(1);
    // Scanning again now joins straight away, and the request is answered.
    await connectCode(vishnu, code, { request: true });
    expect(await memberIds(asha, trip)).toContain(vishnu);
    expect((await loadLedger(asha)).joinRequests).toEqual([]);
  });
});
