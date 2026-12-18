import { eq } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { pairBalance } from '#domain/balances';

import { db, sql } from '../../server/db/client';
import { expense, expenseSplit } from '../../server/db/schema';
import {
  addExpense,
  deleteExpense,
  editExpense,
  type ExpenseInput,
} from '../../server/lib/actions';
import { loadLedger } from '../../server/lib/ledger';
import { seeder } from '../seed';

const seed = seeder();
let asha: string; // me
let bina: string; // a direct friend
let chirag: string; // only shares a group with me
let dev: string; // a stranger to me
let trip: string; // Asha + Chirag
let devsGroup: string; // Dev alone

beforeAll(async () => {
  asha = await seed.person('Asha Rao');
  bina = await seed.person('Bina Shah');
  chirag = await seed.person('Chirag Iyer');
  dev = await seed.person('Dev Menon');
  await seed.friends(asha, bina);
  trip = await seed.group('Goa trip', asha, [asha, chirag]);
  devsGroup = await seed.group('Dev’s flat', dev, [dev]);
});

afterAll(async () => {
  await seed.cleanup();
  await sql.end();
});

function input(partial: Partial<ExpenseInput>): ExpenseInput {
  return {
    description: 'Dinner',
    amountMinor: 3000,
    category: 'food',
    paidBy: asha,
    participantIds: [asha, bina],
    groupId: null,
    ...partial,
  };
}

/** The shares as stored, which is what every balance is computed from. */
async function storedShares(expenseId: string) {
  const rows = await db.select().from(expenseSplit).where(eq(expenseSplit.expenseId, expenseId));
  return Object.fromEntries(rows.map((r) => [r.userId, r.shareMinor]));
}

const refusal = (code: string, message: string) => ({ data: { code, message } });

describe('adding an expense', () => {
  it('splits ₹1,000.01 three ways into shares that sum to exactly ₹1,000.01', async () => {
    // Chirag is connected through the trip, so a direct split with him is allowed.
    const e = await addExpense(
      asha,
      input({ amountMinor: 100001, participantIds: [asha, bina, chirag] }),
    );
    const shares = await storedShares(e.id);
    expect(shares).toEqual({ [asha]: 33334, [bina]: 33334, [chirag]: 33333 });
    expect(Object.values(shares).reduce((a, b) => a + b, 0)).toBe(100001);
  });

  it('stores exact shares as given and shares the rest equally', async () => {
    const e = await addExpense(
      asha,
      input({ amountMinor: 100000, participantIds: [asha, bina], fixedShares: { [bina]: 40000 } }),
    );
    expect(await storedShares(e.id)).toEqual({ [asha]: 60000, [bina]: 40000 });
  });

  it('refuses an exact amount for someone outside the split', async () => {
    await expect(
      addExpense(asha, input({ participantIds: [asha, bina], fixedShares: { [chirag]: 100 } })),
    ).rejects.toMatchObject(refusal('invalid', 'Exact amounts are only for people in the split.'));
  });

  it('names an expense with no description after its kind', async () => {
    const e = await addExpense(asha, input({ description: '   ', category: 'travel' }));
    expect(e.description).toBe('Travel');
  });

  it('records a personal expense with one share, the payer’s', async () => {
    const e = await addExpense(asha, input({ amountMinor: 4500, participantIds: [asha] }));
    expect(await storedShares(e.id)).toEqual({ [asha]: 4500 });
  });

  it('refuses to split with someone you are not connected to', async () => {
    await expect(addExpense(asha, input({ participantIds: [asha, dev] }))).rejects.toMatchObject(
      refusal('invalid', 'You can only split with people you’re connected to.'),
    );
  });

  it('refuses a stranger as the payer', async () => {
    await expect(addExpense(asha, input({ paidBy: dev }))).rejects.toMatchObject(
      refusal('invalid', 'You can only split with people you’re connected to.'),
    );
  });

  it('refuses an expense between friends that you are not part of', async () => {
    await expect(
      addExpense(asha, input({ paidBy: bina, participantIds: [bina] })),
    ).rejects.toMatchObject(refusal('invalid', 'Add yourself as the payer or to the split.'));
  });

  it('refuses exact amounts that add up to more than the total', async () => {
    await expect(
      addExpense(asha, input({ amountMinor: 1000, fixedShares: { [asha]: 800, [bina]: 400 } })),
    ).rejects.toMatchObject(refusal('invalid', 'The exact amounts add up to more than the total.'));
  });

  it('refuses exact amounts for everyone that fall short of the total', async () => {
    await expect(
      addExpense(asha, input({ amountMinor: 1000, fixedShares: { [asha]: 300, [bina]: 300 } })),
    ).rejects.toMatchObject(refusal('invalid', 'The exact amounts don’t add up to the total.'));
  });

  it('writes nothing when it refuses', async () => {
    const before = (await loadLedger(asha)).expenses.length;
    await addExpense(asha, input({ participantIds: [asha, dev] })).catch(() => undefined);
    expect((await loadLedger(asha)).expenses.length).toBe(before);
  });
});

describe('adding an expense in a group', () => {
  it('lets group members split even when they are not direct friends', async () => {
    const e = await addExpense(
      asha,
      input({ groupId: trip, paidBy: chirag, participantIds: [asha, chirag] }),
    );
    expect(await storedShares(e.id)).toEqual({ [asha]: 1500, [chirag]: 1500 });
  });

  it('refuses anyone who is not in the group, even a friend', async () => {
    await expect(
      addExpense(asha, input({ groupId: trip, participantIds: [asha, bina] })),
    ).rejects.toMatchObject(refusal('invalid', 'Everyone in the split must be in the group.'));
  });

  it('treats a group you are not in as not existing', async () => {
    await expect(
      addExpense(asha, input({ groupId: devsGroup, paidBy: dev, participantIds: [dev] })),
    ).rejects.toMatchObject(refusal('not_found', 'You’re not in that group anymore.'));
  });
});

describe('editing an expense', () => {
  it('recomputes the shares so they still add up to the new amount', async () => {
    const e = await addExpense(asha, input({ amountMinor: 3000 }));
    const edited = await editExpense(
      asha,
      e.id,
      input({ amountMinor: 1001, participantIds: [asha, bina, chirag] }),
    );
    expect(edited.amountMinor).toBe(1001);
    expect(await storedShares(e.id)).toEqual({ [asha]: 334, [bina]: 334, [chirag]: 333 });
  });

  it('only lets the person who added it change it', async () => {
    const e = await addExpense(asha, input({ amountMinor: 3000 }));
    await expect(editExpense(bina, e.id, input({ amountMinor: 1 }))).rejects.toMatchObject(
      refusal('forbidden', 'Only the person who added it can change it.'),
    );
    const [row] = await db.select().from(expense).where(eq(expense.id, e.id));
    expect(row?.amountMinor).toBe(3000);
  });

  it('applies the same split rules as adding', async () => {
    const e = await addExpense(asha, input({}));
    await expect(
      editExpense(asha, e.id, input({ participantIds: [asha, dev] })),
    ).rejects.toMatchObject(
      refusal('invalid', 'You can only split with people you’re connected to.'),
    );
    expect(await storedShares(e.id)).toEqual({ [asha]: 1500, [bina]: 1500 });
  });
});

describe('deleting an expense', () => {
  it('only lets the person who added it delete it, even if they are in it', async () => {
    const e = await addExpense(asha, input({}));
    await expect(deleteExpense(bina, e.id)).rejects.toMatchObject(
      refusal('forbidden', 'Only the person who added it can delete it.'),
    );
    expect((await loadLedger(bina)).expenses.some((x) => x.id === e.id)).toBe(true);
  });

  it('removes it from everyone’s ledger and balances when the creator deletes it', async () => {
    const before = pairBalance(asha, bina, (await loadLedger(asha)).expenses, []).totalMinor;
    const e = await addExpense(asha, input({ amountMinor: 5000 }));
    const during = pairBalance(asha, bina, (await loadLedger(asha)).expenses, []).totalMinor;
    expect(during - before).toBe(2500);

    expect(await deleteExpense(asha, e.id)).toEqual({ description: 'Dinner', amountMinor: 5000 });
    for (const who of [asha, bina])
      expect((await loadLedger(who)).expenses.some((x) => x.id === e.id)).toBe(false);
    expect(pairBalance(asha, bina, (await loadLedger(asha)).expenses, []).totalMinor).toBe(before);
    expect(await storedShares(e.id)).toEqual({});
  });

  it('says it is already gone the second time', async () => {
    const e = await addExpense(asha, input({}));
    await deleteExpense(asha, e.id);
    await expect(deleteExpense(asha, e.id)).rejects.toMatchObject(
      refusal('not_found', 'That expense is already gone.'),
    );
  });
});
