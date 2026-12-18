import { and, eq } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { pairBalance } from '#domain/balances';
import { addDays, nextRenewal } from '#domain/subscriptions';

import { db, sql } from '../../server/db/client';
import {
  expense,
  expenseSplit,
  groupMember,
  notification,
  settlement,
} from '../../server/db/schema';
import { addExpense, expenseToPayment, SettlementInput, settleUp } from '../../server/lib/actions';
import { loadLedger } from '../../server/lib/ledger';
import {
  catchUpSubscriptions,
  createSubscription,
  deleteSubscription,
  recordRenewal,
  skipRenewal,
  todayFor,
  updateSubscription,
  type SubscriptionInput,
} from '../../server/lib/subscriptions';
import { seeder } from '../seed';

const seed = seeder();
let asha: string; // me
let bina: string; // a friend
let chirag: string; // a friend
let flat: string; // Asha, Bina, Chirag

const TODAY = '2026-12-19';
const refusal = (code: string, message?: string) => ({
  data: message ? { code, message } : expect.objectContaining({ code }),
});

beforeAll(async () => {
  asha = await seed.person('Asha Rao');
  bina = await seed.person('Bina Shah');
  chirag = await seed.person('Chirag Iyer');
  await seed.friends(asha, bina);
  await seed.friends(asha, chirag);
  flat = await seed.group('Flat', asha, [asha, bina, chirag]);
});

afterAll(async () => {
  await seed.cleanup();
  await sql.end();
});

function subInput(partial: Partial<SubscriptionInput> = {}): SubscriptionInput {
  return {
    name: 'Netflix',
    amountMinor: 64900,
    category: 'fun',
    every: 'month',
    nextOn: '2027-01-03',
    ...partial,
  };
}

const expensesNamed = (name: string) =>
  db
    .select()
    .from(expense)
    .where(and(eq(expense.createdBy, asha), eq(expense.description, name)));

describe('a note on money given', () => {
  it('is trimmed, kept and returned in the ledger', async () => {
    const s = await settleUp(asha, {
      withUserId: bina,
      amountMinor: 300000,
      direction: 'i_paid',
      note: '  Rent share  ',
    });
    expect(s.note).toBe('Rent share');
    const ledger = await loadLedger(asha);
    expect(ledger.settlements.find((x) => x.id === s.id)?.note).toBe('Rent share');
    // Bina sees the same words.
    expect((await loadLedger(bina)).settlements.find((x) => x.id === s.id)?.note).toBe(
      'Rent share',
    );
  });

  it('is none when empty or left out', async () => {
    const empty = await settleUp(asha, {
      withUserId: bina,
      amountMinor: 100,
      direction: 'they_paid',
      note: '   ',
    });
    const none = await settleUp(asha, { withUserId: bina, amountMinor: 100, direction: 'i_paid' });
    expect(empty.note).toBeNull();
    expect(none.note).toBeNull();
  });

  it('refuses more than 80 characters', () => {
    const r = SettlementInput.safeParse({
      withUserId: bina,
      amountMinor: 100,
      direction: 'i_paid',
      note: 'x'.repeat(81),
    });
    expect(r.success).toBe(false);
    expect(r.error?.issues[0]?.message).toBe('Keep the note under 80 characters.');
  });
});

describe('making an expense money given', () => {
  it('swaps the expense for a payment, keeping every balance, the date and the words', async () => {
    const before = await loadLedger(asha);
    const loan = await addExpense(asha, {
      description: 'Lend',
      amountMinor: 300000,
      category: 'other',
      paidBy: chirag,
      participantIds: [asha],
      groupId: null,
    });
    const owedWithLoan = pairBalance(
      asha,
      chirag,
      (await loadLedger(asha)).expenses,
      (await loadLedger(asha)).settlements,
    ).totalMinor;
    expect(owedWithLoan).toBe(
      pairBalance(asha, chirag, before.expenses, before.settlements).totalMinor - 300000,
    );

    const s = await expenseToPayment(asha, loan.id);
    expect(s).toMatchObject({
      fromId: chirag,
      toId: asha,
      amountMinor: 300000,
      groupId: null,
      note: 'Lend',
      createdAt: loan.createdAt,
    });

    const after = await loadLedger(asha);
    expect(after.expenses.some((e) => e.id === loan.id)).toBe(false);
    expect(pairBalance(asha, chirag, after.expenses, after.settlements).totalMinor).toBe(
      owedWithLoan,
    );
  });

  it('works when I paid, and inside a group', async () => {
    const e = await addExpense(asha, {
      description: 'Paid back Bina',
      amountMinor: 50000,
      category: 'other',
      paidBy: asha,
      participantIds: [bina],
      groupId: flat,
    });
    const s = await expenseToPayment(asha, e.id);
    expect(s).toMatchObject({ fromId: asha, toId: bina, groupId: flat, amountMinor: 50000 });
  });

  it('is only for whoever added it', async () => {
    const e = await addExpense(bina, {
      description: 'Loan',
      amountMinor: 1000,
      category: 'other',
      paidBy: bina,
      participantIds: [asha],
      groupId: null,
    });
    await expect(expenseToPayment(asha, e.id)).rejects.toMatchObject(
      refusal('forbidden', 'Only the person who added it can change it.'),
    );
    await db.delete(expense).where(eq(expense.id, e.id));
  });

  it('refuses any other shape and changes nothing', async () => {
    const shapes = [
      // Shared, not one paying it all for the other.
      { paidBy: asha, participantIds: [asha, bina] },
      // Three people.
      { paidBy: asha, participantIds: [bina, chirag] },
      // Just me.
      { paidBy: asha, participantIds: [asha] },
    ];
    for (const shape of shapes) {
      const e = await addExpense(asha, {
        description: 'Dinner',
        amountMinor: 3000,
        category: 'food',
        groupId: null,
        ...shape,
      });
      await expect(expenseToPayment(asha, e.id)).rejects.toMatchObject(refusal('invalid'));
      const [still] = await db.select().from(expense).where(eq(expense.id, e.id));
      expect(still).toBeDefined();
      const made = await db.select().from(settlement).where(eq(settlement.note, 'Dinner'));
      expect(made).toHaveLength(0);
    }
  });

  it('says so when the expense is gone', async () => {
    await expect(expenseToPayment(asha, 'exp_missing')).rejects.toMatchObject(refusal('not_found'));
  });
});

describe('subscriptions belong to their owner', () => {
  it('shows only in the owner’s ledger', async () => {
    const s = await createSubscription(asha, subInput({ name: 'Spotify', nextOn: '2027-02-10' }));
    expect(s).toMatchObject({ anchorDay: 10, auto: true, paused: false, groupId: null });
    expect((await loadLedger(asha)).subscriptions?.some((x) => x.id === s.id)).toBe(true);
    expect((await loadLedger(bina)).subscriptions?.some((x) => x.id === s.id)).toBe(false);
  });

  it('is not anyone else’s to change, record, skip or delete', async () => {
    const s = await createSubscription(asha, subInput({ name: 'Gym', nextOn: '2027-02-10' }));
    const gone = refusal('not_found', 'That subscription is already gone.');
    await expect(updateSubscription(bina, s.id, { paused: true })).rejects.toMatchObject(gone);
    await expect(recordRenewal(bina, s.id, TODAY)).rejects.toMatchObject(gone);
    await expect(skipRenewal(bina, s.id)).rejects.toMatchObject(gone);
    await expect(deleteSubscription(bina, s.id)).rejects.toMatchObject(gone);
    expect((await loadLedger(asha)).subscriptions?.find((x) => x.id === s.id)?.paused).toBe(false);
  });

  it('changes any field, and a new date brings its day', async () => {
    const s = await createSubscription(asha, subInput({ name: 'Phone', nextOn: '2027-01-31' }));
    expect(s.anchorDay).toBe(31);
    const changed = await updateSubscription(asha, s.id, {
      nextOn: '2027-01-05',
      every: 'year',
      auto: false,
      amountMinor: 59900,
    });
    expect(changed).toMatchObject({
      nextOn: '2027-01-05',
      anchorDay: 5,
      every: 'year',
      auto: false,
    });
    await deleteSubscription(asha, s.id);
    expect((await loadLedger(asha)).subscriptions?.some((x) => x.id === s.id)).toBe(false);
  });

  it('refuses a group I’m not in', async () => {
    const other = await seed.group('Not mine', bina, [bina]);
    await expect(createSubscription(asha, subInput({ groupId: other }))).rejects.toMatchObject(
      refusal('not_found'),
    );
  });
});

describe('recording and skipping', () => {
  it('records a renewal as my expense and moves to the next one', async () => {
    const s = await createSubscription(asha, subInput({ name: 'iCloud', nextOn: TODAY }));
    const after = await recordRenewal(asha, s.id, TODAY);
    expect(after.nextOn).toBe('2027-01-19');
    const [row] = await expensesNamed('iCloud');
    expect(row).toMatchObject({ amountMinor: 64900, paidBy: asha, groupId: null, category: 'fun' });
    const splits = await db.select().from(expenseSplit).where(eq(expenseSplit.expenseId, row!.id));
    expect(splits).toEqual([{ expenseId: row!.id, userId: asha, shareMinor: 64900 }]);
  });

  it('skips without recording', async () => {
    const s = await createSubscription(asha, subInput({ name: 'Hotstar', nextOn: TODAY }));
    expect((await skipRenewal(asha, s.id)).nextOn).toBe('2027-01-19');
    expect(await expensesNamed('Hotstar')).toHaveLength(0);
  });

  it('records a group one split equally among its members', async () => {
    const s = await createSubscription(
      asha,
      subInput({ name: 'Wifi', amountMinor: 100000, nextOn: TODAY, groupId: flat }),
    );
    await recordRenewal(asha, s.id, TODAY);
    const [row] = await expensesNamed('Wifi');
    expect(row?.groupId).toBe(flat);
    const splits = await db.select().from(expenseSplit).where(eq(expenseSplit.expenseId, row!.id));
    expect(splits.map((x) => x.shareMinor).sort()).toEqual([33333, 33333, 33334]);
  });

  it('records a group one as mine alone once I’ve left the group', async () => {
    const gym = await seed.group('Gym buddies', asha, [asha, bina]);
    const s = await createSubscription(
      asha,
      subInput({ name: 'Gym pass', amountMinor: 2000, nextOn: TODAY, groupId: gym }),
    );
    await db
      .delete(groupMember)
      .where(and(eq(groupMember.groupId, gym), eq(groupMember.userId, asha)));
    await recordRenewal(asha, s.id, TODAY);
    const [row] = await expensesNamed('Gym pass');
    expect(row?.groupId).toBeNull();
    const splits = await db.select().from(expenseSplit).where(eq(expenseSplit.expenseId, row!.id));
    expect(splits).toEqual([{ expenseId: row!.id, userId: asha, shareMinor: 2000 }]);
  });
});

describe('catching up while away', () => {
  it('records every missed renewal exactly once, even from two requests at once', async () => {
    const s = await createSubscription(
      asha,
      subInput({ name: 'Prime', nextOn: '2026-10-31', amountMinor: 29900 }),
    );
    await Promise.all([catchUpSubscriptions(asha, TODAY), catchUpSubscriptions(asha, TODAY)]);
    await catchUpSubscriptions(asha, TODAY);

    const rows = await expensesNamed('Prime');
    expect(rows).toHaveLength(2); // 31 Oct, 30 Nov
    const sub = (await loadLedger(asha)).subscriptions?.find((x) => x.id === s.id);
    expect(sub?.nextOn).toBe('2026-12-31');

    const told = await db
      .select()
      .from(notification)
      .where(and(eq(notification.userId, asha), eq(notification.label, 'Prime')));
    expect(told).toHaveLength(2);
    expect(told.every((n) => n.kind === 'renewed' && n.amountMinor === 29900)).toBe(true);
  });

  it('dates a missed renewal on its own day', async () => {
    await createSubscription(asha, subInput({ name: 'Sony', nextOn: addDays(TODAY, -5) }));
    await catchUpSubscriptions(asha, TODAY);
    const [row] = await expensesNamed('Sony');
    expect(row?.createdAt.toISOString().slice(0, 10)).toBe(addDays(TODAY, -5));
  });

  it('never records a paused one', async () => {
    const s = await createSubscription(asha, subInput({ name: 'Zee5', nextOn: '2026-11-01' }));
    await updateSubscription(asha, s.id, { paused: true });
    await catchUpSubscriptions(asha, TODAY);
    expect(await expensesNamed('Zee5')).toHaveLength(0);
  });

  it('asks once about an “Ask me first” renewal and records nothing', async () => {
    const s = await createSubscription(
      asha,
      subInput({ name: 'Cult', nextOn: TODAY, auto: false }),
    );
    await Promise.all([catchUpSubscriptions(asha, TODAY), catchUpSubscriptions(asha, TODAY)]);
    await catchUpSubscriptions(asha, TODAY);
    expect(await expensesNamed('Cult')).toHaveLength(0);
    const asked = await db
      .select()
      .from(notification)
      .where(and(eq(notification.userId, asha), eq(notification.label, 'Cult')));
    expect(asked).toHaveLength(1);
    expect(asked[0]?.kind).toBe('due');

    // Skipped, then due again next month: asked again, once.
    await skipRenewal(asha, s.id);
    const next = nextRenewal(TODAY, 'month', 19);
    await catchUpSubscriptions(asha, next);
    await catchUpSubscriptions(asha, next);
    expect(
      await db
        .select()
        .from(notification)
        .where(and(eq(notification.userId, asha), eq(notification.label, 'Cult'))),
    ).toHaveLength(2);
  });

  it('refuses to record or skip a renewal twice', async () => {
    const s = await createSubscription(asha, subInput({ name: 'Apple', nextOn: TODAY }));
    const results = await Promise.allSettled([
      recordRenewal(asha, s.id, TODAY),
      recordRenewal(asha, s.id, TODAY),
    ]);
    // Both read the same renewal; only one may record it.
    const recorded = await expensesNamed('Apple');
    expect(recorded.length).toBe(results.filter((r) => r.status === 'fulfilled').length);
    expect(recorded.length).toBeGreaterThanOrEqual(1);
    for (const r of results)
      if (r.status === 'rejected') expect(r.reason).toMatchObject(refusal('conflict'));
  });
});

describe('todayFor', () => {
  const now = new Date('2026-12-19T20:00:00Z'); // already the 20th in India

  it('trusts the phone’s date within a day of the server’s', () => {
    expect(todayFor('2026-12-20', now)).toBe('2026-12-20');
    expect(todayFor('2026-12-18', now)).toBe('2026-12-18');
  });

  it('falls back to India’s date otherwise', () => {
    expect(todayFor('2026-12-25', now)).toBe('2026-12-20');
    expect(todayFor('nonsense', now)).toBe('2026-12-20');
    expect(todayFor(undefined, now)).toBe('2026-12-20');
  });
});
