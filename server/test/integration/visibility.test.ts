import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { peopleBalances } from '#domain/views';

import { sql } from '../../server/db/client';
import { addExpense, settleUp } from '../../server/lib/actions';
import { loadLedger } from '../../server/lib/ledger';
import { seeder } from '../seed';

/**
 * Who sees what. Asha and Bina are friends; Asha and Chirag share the Goa trip; Dev and Esha
 * are friends in their own flat group, and strangers to Asha.
 */
const seed = seeder();
let asha: string, bina: string, chirag: string, dev: string, esha: string;
let trip: string, flat: string;
const ids: Record<string, string> = {};

beforeAll(async () => {
  asha = await seed.person('Asha Rao');
  bina = await seed.person('Bina Shah');
  chirag = await seed.person('Chirag Iyer');
  dev = await seed.person('Dev Menon');
  esha = await seed.person('Esha Kapoor');
  await seed.friends(asha, bina);
  await seed.friends(dev, esha);
  trip = await seed.group('Goa trip', asha, [asha, chirag]);
  flat = await seed.group('Flat 4B', dev, [dev, esha]);

  const base = { category: 'food' as const, description: '' };
  ids.direct = (
    await addExpense(asha, {
      ...base,
      amountMinor: 60000,
      paidBy: asha,
      participantIds: [asha, bina],
      groupId: null,
    })
  ).id;
  ids.trip = (
    await addExpense(chirag, {
      ...base,
      amountMinor: 90000,
      paidBy: chirag,
      participantIds: [asha, chirag],
      groupId: trip,
    })
  ).id;
  ids.flat = (
    await addExpense(dev, {
      ...base,
      amountMinor: 40000,
      paidBy: dev,
      participantIds: [dev, esha],
      groupId: flat,
    })
  ).id;
  ids.theirs = (
    await addExpense(dev, {
      ...base,
      amountMinor: 1000,
      paidBy: dev,
      participantIds: [dev, esha],
      groupId: null,
    })
  ).id;
  ids.theirPayment = (
    await settleUp(esha, { withUserId: dev, amountMinor: 500, direction: 'i_paid' })
  ).id;
});

afterAll(async () => {
  await seed.cleanup();
  await sql.end();
});

describe('what a person can see', () => {
  it('shows only the groups you belong to', async () => {
    const ledger = await loadLedger(asha);
    expect(ledger.groups.map((g) => g.id)).toEqual([trip]);
    expect(ledger.groups[0]?.memberIds.sort()).toEqual([asha, chirag].sort());
  });

  it('shows your groups’ expenses and direct expenses that involve you, nothing else', async () => {
    const seen = (await loadLedger(asha)).expenses.map((e) => e.id).sort();
    expect(seen).toEqual([ids.direct, ids.trip].sort());
  });

  it('hides a group’s expenses from a friend who is not in that group', async () => {
    const seen = (await loadLedger(bina)).expenses.map((e) => e.id);
    expect(seen).toEqual([ids.direct]);
  });

  it('hides payments between other people', async () => {
    expect((await loadLedger(asha)).settlements).toEqual([]);
    expect((await loadLedger(dev)).settlements.map((s) => s.id)).toEqual([ids.theirPayment]);
  });

  it('only names people you are connected to or share activity with', async () => {
    const ledger = await loadLedger(asha);
    expect(Object.keys(ledger.users).sort()).toEqual([asha, bina, chirag].sort());
    expect(ledger.friendIds.sort()).toEqual([bina, chirag].sort());
    expect(ledger.directFriendIds).toEqual([bina]);
  });

  it('refuses someone who has no account', async () => {
    await expect(loadLedger('test_nobody')).rejects.toMatchObject({
      data: { code: 'unauthorized', message: 'Sign in to continue.' },
    });
  });
});

describe('balances from what the server sends', () => {
  it('gives one balance per person across groups and direct expenses', async () => {
    const people = peopleBalances(await loadLedger(asha));
    const by = Object.fromEntries(people.map((p) => [p.user.id, p.balanceMinor]));
    // Bina owes half of the ₹600 dinner; Asha owes Chirag half of the ₹900 trip expense.
    expect(by).toEqual({ [bina]: 30000, [chirag]: -45000 });
  });

  it('a payment for the full amount settles the person, whatever group the debt was in', async () => {
    const extra = seeder();
    const a = await extra.person('Asha Two');
    const c = await extra.person('Chirag Two');
    const g = await extra.group('Trip two', a, [a, c]);
    try {
      await addExpense(c, {
        description: 'Hotel',
        category: 'stay',
        amountMinor: 90001,
        paidBy: c,
        participantIds: [a, c],
        groupId: g,
      });
      const owed = peopleBalances(await loadLedger(a)).find((p) => p.user.id === c);
      expect(owed?.balanceMinor).toBe(-45001);

      await settleUp(a, { withUserId: c, amountMinor: 45001, direction: 'i_paid' });
      for (const [who, other] of [
        [a, c],
        [c, a],
      ] as const) {
        const p = peopleBalances(await loadLedger(who)).find((x) => x.user.id === other);
        expect(p?.balanceMinor).toBe(0);
      }
    } finally {
      await extra.cleanup();
    }
  });
});
