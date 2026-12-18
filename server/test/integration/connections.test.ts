import { afterAll, describe, expect, it } from 'vitest';

import { pairBalance } from '#domain/balances';

import { db, sql } from '../../server/db/client';
import { addExpense, settleUp, type ExpenseInput } from '../../server/lib/actions';
import { connectedTo, friendIds } from '../../server/lib/graph';
import { loadLedger } from '../../server/lib/ledger';
import { addGroupMembers, leaveGroup, removeFriend } from '../../server/lib/membership';
import { markAllRead, notificationsFor } from '../../server/lib/notifications';
import { seeder } from '../seed';

// Every test builds its own small world, so none depends on another's balances.
const seed = seeder();

afterAll(async () => {
  await seed.cleanup();
  await sql.end();
});

/** Asha and Bina are friends; Asha and Chirag share the Goa trip; Dev knows nobody. */
async function world() {
  const asha = await seed.person('Asha Rao');
  const bina = await seed.person('Bina Shah');
  const chirag = await seed.person('Chirag Iyer');
  const dev = await seed.person('Dev Menon');
  await seed.friends(asha, bina);
  const trip = await seed.group('Goa trip', asha, [asha, chirag]);
  return { asha, bina, chirag, dev, trip };
}

const spend = (me: string, input: Omit<ExpenseInput, 'description' | 'category'>) =>
  addExpense(me, { description: 'Dinner', category: 'food', ...input });

const refusal = (code: string, message: string) => ({ data: { code, message } });

async function balance(me: string, other: string) {
  const l = await loadLedger(me);
  return pairBalance(me, other, l.expenses, l.settlements).totalMinor;
}

describe('who you are connected to', () => {
  it('counts direct friends and people you share a group with, never yourself', async () => {
    const { asha, bina, chirag, dev } = await world();
    expect([...(await connectedTo(db, asha))].sort()).toEqual([bina, chirag].sort());
    expect([...(await connectedTo(db, chirag))]).toEqual([asha]);
    expect([...(await connectedTo(db, dev))]).toEqual([]);
  });

  it('works the same from either side of a friendship', async () => {
    const { asha, bina } = await world();
    expect([...(await friendIds(db, asha))]).toEqual([bina]);
    expect([...(await friendIds(db, bina))]).toEqual([asha]);
  });
});

describe('settling up', () => {
  it('refuses to settle with someone you are not connected to', async () => {
    const { asha, dev } = await world();
    await expect(
      settleUp(asha, { withUserId: dev, amountMinor: 100, direction: 'i_paid' }),
    ).rejects.toMatchObject(
      refusal('not_found', 'You can only settle up with people you’re connected to.'),
    );
    expect((await loadLedger(dev)).settlements).toEqual([]);
  });

  it('refuses to record a payment to yourself', async () => {
    const { asha } = await world();
    await expect(
      settleUp(asha, { withUserId: asha, amountMinor: 100, direction: 'i_paid' }),
    ).rejects.toMatchObject(
      refusal('not_found', 'You can only settle up with people you’re connected to.'),
    );
  });

  it('records who paid whom from the direction you chose', async () => {
    const { asha, bina } = await world();
    const paid = await settleUp(asha, { withUserId: bina, amountMinor: 700, direction: 'i_paid' });
    expect(paid).toMatchObject({ fromId: asha, toId: bina, amountMinor: 700, groupId: null });
    expect(await balance(asha, bina)).toBe(700);
    const got = await settleUp(asha, {
      withUserId: bina,
      amountMinor: 700,
      direction: 'they_paid',
    });
    expect(got).toMatchObject({ fromId: bina, toId: asha, amountMinor: 700 });
    expect(await balance(asha, bina)).toBe(0);
  });

  it('lets you settle with someone you only share a group with', async () => {
    const { asha, chirag } = await world();
    const s = await settleUp(asha, { withUserId: chirag, amountMinor: 50, direction: 'i_paid' });
    expect(s).toMatchObject({ fromId: asha, toId: chirag });
  });

  it('brings a balance to zero for both people when the full amount is paid', async () => {
    const { asha, bina } = await world();
    await spend(bina, {
      amountMinor: 1001,
      paidBy: bina,
      participantIds: [asha, bina],
      groupId: null,
    });
    // The odd paisa goes to the first person in the split: Asha owes ₹5.01.
    expect(await balance(asha, bina)).toBe(-501);
    expect(await balance(bina, asha)).toBe(501);
    await settleUp(asha, { withUserId: bina, amountMinor: 501, direction: 'i_paid' });
    expect(await balance(asha, bina)).toBe(0);
    expect(await balance(bina, asha)).toBe(0);
  });
});

describe('ending a connection', () => {
  it('will not remove a friend while money is open between you', async () => {
    const { asha, bina } = await world();
    await spend(asha, {
      amountMinor: 2000,
      paidBy: asha,
      participantIds: [asha, bina],
      groupId: null,
    });
    await expect(removeFriend(asha, bina)).rejects.toMatchObject(
      refusal('conflict', 'Settle up with Bina Shah first.'),
    );
    expect([...(await friendIds(db, asha))]).toEqual([bina]);
  });

  it('removes a friend once you are settled up, keeping the shared history', async () => {
    const { asha, bina } = await world();
    await spend(asha, {
      amountMinor: 200,
      paidBy: asha,
      participantIds: [asha, bina],
      groupId: null,
    });
    await settleUp(asha, { withUserId: bina, amountMinor: 100, direction: 'they_paid' });
    expect(await removeFriend(asha, bina)).toEqual({ name: 'Bina Shah' });
    expect([...(await friendIds(db, asha))]).toEqual([]);
    expect((await loadLedger(asha)).expenses).toHaveLength(1);
    await expect(removeFriend(asha, bina)).rejects.toMatchObject(
      refusal('not_found', 'This person isn’t your friend anymore.'),
    );
  });

  it('will not let you leave a group while you owe someone in it', async () => {
    const { asha, chirag, trip } = await world();
    await spend(chirag, {
      amountMinor: 3000,
      paidBy: chirag,
      participantIds: [asha, chirag],
      groupId: trip,
    });
    await expect(leaveGroup(asha, trip)).rejects.toMatchObject(
      refusal('conflict', 'Settle up with Chirag Iyer before you leave Goa trip.'),
    );
    expect((await loadLedger(asha)).groups.map((g) => g.id)).toEqual([trip]);
  });

  it('lets you leave a settled group; the last one out deletes it', async () => {
    const { asha, chirag, trip } = await world();
    expect(await leaveGroup(asha, trip)).toEqual({ name: 'Goa trip', deleted: false });
    expect((await loadLedger(asha)).groups).toEqual([]);
    expect(await leaveGroup(chirag, trip)).toEqual({ name: 'Goa trip', deleted: true });
    expect((await loadLedger(chirag)).groups).toEqual([]);
  });

  it('adds only people you are connected to into a group', async () => {
    const { asha, bina, chirag, dev, trip } = await world();
    await expect(addGroupMembers(asha, trip, [bina, dev])).rejects.toMatchObject(
      refusal('forbidden', 'You can only add people you’re connected to.'),
    );
    const g = await addGroupMembers(asha, trip, [bina]);
    expect(g.memberIds.sort()).toEqual([asha, bina, chirag].sort());
  });

  it('refuses to add people to a group you are not in', async () => {
    const { dev, trip } = await world();
    await expect(addGroupMembers(dev, trip, [])).rejects.toMatchObject(
      refusal('not_found', 'You’re not in that group anymore.'),
    );
  });
});

describe('notifications', () => {
  it('tells everyone an expense touches, except the person who added it', async () => {
    const { asha, bina, chirag, trip } = await world();
    const e = await spend(asha, {
      amountMinor: 900,
      paidBy: asha,
      participantIds: [asha, chirag],
      groupId: trip,
    });
    expect((await notificationsFor(asha)).notifications).toEqual([]);
    expect((await notificationsFor(bina)).notifications).toEqual([]);
    const { notifications, unread } = await notificationsFor(chirag);
    expect(unread).toBe(1);
    expect(notifications[0]).toMatchObject({
      kind: 'expense',
      actorId: asha,
      groupId: trip,
      expenseId: e.id,
      amountMinor: 900,
      readAt: null,
    });
  });

  it('counts nothing unread once you have opened them', async () => {
    const { asha, bina } = await world();
    await settleUp(asha, { withUserId: bina, amountMinor: 300, direction: 'i_paid' });
    expect((await notificationsFor(bina)).unread).toBe(1);
    await markAllRead(bina);
    const after = await notificationsFor(bina);
    expect(after.unread).toBe(0);
    expect(after.notifications[0]).toMatchObject({ kind: 'settle', amountMinor: 300 });
    expect(after.notifications[0]?.readAt).not.toBeNull();
  });
});
