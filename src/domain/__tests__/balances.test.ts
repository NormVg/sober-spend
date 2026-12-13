import {
  balanceAfterSettlement,
  balancesWithEveryone,
  groupNets,
  pairBalance,
  spentBy,
  splitEqually,
  splitWithFixed,
} from '../balances';
import type { Expense, Settlement } from '../types';

let seq = 0;
function expense(partial: Partial<Expense> & Pick<Expense, 'amountMinor' | 'paidBy'>): Expense {
  const participants = partial.splits ?? splitEqually(partial.amountMinor, ['me', 'aman', 'riya']);
  return {
    id: `e${seq++}`,
    description: 'test',
    category: 'other',
    groupId: null,
    createdBy: partial.paidBy,
    createdAt: '2026-12-10T10:00:00.000Z',
    ...partial,
    splits: participants,
  };
}

function settlement(
  fromId: string,
  toId: string,
  amountMinor: number,
  groupId: string | null = null,
): Settlement {
  return {
    id: `s${seq++}`,
    fromId,
    toId,
    amountMinor,
    groupId,
    createdAt: '2026-12-11T10:00:00.000Z',
  };
}

describe('splitEqually', () => {
  it('sums exactly to the total, giving remainders to the first people', () => {
    const splits = splitEqually(1000, ['a', 'b', 'c']);
    expect(splits.map((s) => s.shareMinor)).toEqual([334, 333, 333]);
    expect(splits.reduce((n, s) => n + s.shareMinor, 0)).toBe(1000);
  });

  it('returns nothing for no participants', () => {
    expect(splitEqually(500, [])).toEqual([]);
  });
});

describe('pairBalance', () => {
  it('counts the other person share when I paid', () => {
    const e = expense({ amountMinor: 3000, paidBy: 'me' });
    expect(pairBalance('me', 'aman', [e], []).totalMinor).toBe(1000);
  });

  it('counts my share as debt when they paid', () => {
    const e = expense({ amountMinor: 3000, paidBy: 'aman' });
    expect(pairBalance('me', 'aman', [e], []).totalMinor).toBe(-1000);
  });

  it('ignores expenses paid by a third person', () => {
    const e = expense({ amountMinor: 3000, paidBy: 'riya' });
    expect(pairBalance('me', 'aman', [e], []).totalMinor).toBe(0);
  });

  it('breaks the balance down by group and applies settlements', () => {
    const inGoa = expense({ amountMinor: 3000, paidBy: 'me', groupId: 'goa' });
    const direct = expense({
      amountMinor: 600,
      paidBy: 'aman',
      splits: splitEqually(600, ['me', 'aman']),
    });
    const paidBack = settlement('aman', 'me', 400, 'goa');
    const result = pairBalance('me', 'aman', [inGoa, direct], [paidBack]);
    expect(result.byGroup.get('goa')).toBe(600);
    expect(result.byGroup.get(null)).toBe(-300);
    expect(result.totalMinor).toBe(300);
  });
});

describe('balancesWithEveryone', () => {
  it('returns one balance per other person', () => {
    const e = expense({ amountMinor: 900, paidBy: 'me' });
    const balances = balancesWithEveryone('me', ['me', 'aman', 'riya'], [e], []);
    expect(Object.fromEntries(balances)).toEqual({ aman: 300, riya: 300 });
  });
});

describe('groupNets', () => {
  it('nets always sum to zero', () => {
    const expenses = [
      expense({ amountMinor: 1000, paidBy: 'me', groupId: 'g' }),
      expense({ amountMinor: 2500, paidBy: 'riya', groupId: 'g' }),
    ];
    const nets = groupNets(['me', 'aman', 'riya'], expenses, [
      settlement('aman', 'riya', 500, 'g'),
    ]);
    const total = [...nets.values()].reduce((a, b) => a + b, 0);
    expect(total).toBe(0);
    // Aman's shares: 333 of 1000 and 833 of 2500, minus the 500 he paid back.
    expect(nets.get('aman')).toBe(-(333 + 833) + 500);
  });
});

describe('spentBy', () => {
  it('sums only my share, within the range', () => {
    const inside = expense({ amountMinor: 900, paidBy: 'aman' });
    const outside = expense({
      amountMinor: 900,
      paidBy: 'me',
      createdAt: '2026-11-01T00:00:00.000Z',
    });
    const range = { from: new Date('2026-12-01'), to: new Date('2027-01-01') };
    expect(spentBy('me', [inside, outside], range)).toBe(300);
    expect(spentBy('me', [inside, outside])).toBe(600);
  });
});

describe('splitWithFixed', () => {
  const people = ['me', 'aman', 'riya'];

  it('shares what is left equally among people without a fixed amount', () => {
    const result = splitWithFixed(100000, people, { riya: 40000 });
    expect(result).toEqual({
      ok: true,
      remainderMinor: 60000,
      splits: [
        { userId: 'me', shareMinor: 30000 },
        { userId: 'aman', shareMinor: 30000 },
        { userId: 'riya', shareMinor: 40000 },
      ],
    });
  });

  it('always sums to the total, spreading odd paise', () => {
    const result = splitWithFixed(1001, people, { me: 0 });
    if (!result.ok) throw new Error('expected ok');
    expect(result.splits.reduce((s, x) => s + x.shareMinor, 0)).toBe(1001);
    expect(result.splits.map((s) => s.shareMinor)).toEqual([0, 501, 500]);
  });

  it('reports fixed amounts that exceed the total', () => {
    expect(splitWithFixed(1000, people, { me: 800, aman: 400 })).toEqual({
      ok: false,
      reason: 'over',
      differenceMinor: 200,
    });
  });

  it('reports a shortfall when everyone is fixed and it does not add up', () => {
    expect(splitWithFixed(1000, ['me', 'aman'], { me: 300, aman: 300 })).toEqual({
      ok: false,
      reason: 'under',
      differenceMinor: 400,
    });
  });

  it('accepts everyone fixed when it adds up exactly', () => {
    const result = splitWithFixed(1000, ['me', 'aman'], { me: 250, aman: 750 });
    expect(result.ok && result.splits).toEqual([
      { userId: 'me', shareMinor: 250 },
      { userId: 'aman', shareMinor: 750 },
    ]);
  });

  it('ignores fixed amounts for people not in the split', () => {
    const result = splitWithFixed(900, ['me', 'aman'], { zoya: 500 });
    expect(result.ok && result.splits.map((s) => s.shareMinor)).toEqual([450, 450]);
  });
});

describe('balanceAfterSettlement', () => {
  it('settles them paying back what they owe', () => {
    expect(balanceAfterSettlement(20000, 20000, 'they_paid')).toBe(0);
  });
  it('leaves the rest when they pay part', () => {
    expect(balanceAfterSettlement(20000, 5000, 'they_paid')).toBe(15000);
  });
  it('settles me paying back what I owe', () => {
    expect(balanceAfterSettlement(-297872, 297872, 'i_paid')).toBe(0);
  });
  it('flips to them owing me when I pay more than I owed', () => {
    expect(balanceAfterSettlement(-1000, 3000, 'i_paid')).toBe(2000);
  });
});
