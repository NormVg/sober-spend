import { pairBalance, spentBy, splitEqually } from '../balances';
import {
  budgetStatus,
  comparisonRange,
  monthBar,
  monthOf,
  spendingByCategory,
  wholePercents,
} from '../insights';
import type { Category, Expense, Settlement } from '../types';

let seq = 0;
function expense(
  amountMinor: number,
  category: Category,
  createdAt: string,
  people: string[] = ['me'],
): Expense {
  return {
    id: `e${seq++}`,
    description: 'test',
    amountMinor,
    category,
    paidBy: people[0] ?? 'me',
    splits: splitEqually(amountMinor, people),
    groupId: null,
    createdBy: 'me',
    createdAt,
  };
}

describe('budgetStatus', () => {
  it('is on track when spending runs behind the month', () => {
    // ₹4,000 of ₹10,000 on day 15 of 30: heading for ₹8,000.
    const s = budgetStatus(400_000, 1_000_000, 15, 30);
    expect(s.state).toBe('under');
    expect(s.onTrack).toBe(true);
    expect(s.fraction).toBeCloseTo(0.4);
    expect(s.expectedFraction).toBeCloseTo(0.5);
    expect(s.leftMinor).toBe(600_000);
    expect(s.paceMinor).toBe(800_000);
    expect(s.daysLeft).toBe(16);
    // ₹6,000 over 16 days is ₹375 a day.
    expect(s.dailyMinor).toBe(37_500);
  });

  it('is on the edge when the pace runs over but the budget still holds', () => {
    const s = budgetStatus(700_000, 1_000_000, 15, 30);
    expect(s.state).toBe('edge');
    expect(s.onTrack).toBe(false);
    expect(s.paceMinor).toBe(1_400_000);
    expect(s.leftMinor).toBe(300_000);
    expect(s.dailyMinor).toBe(18_700); // ₹187.50 a day, said as ₹187
  });

  it('is over once spending passes the budget, with nothing left a day', () => {
    const s = budgetStatus(1_080_000, 1_000_000, 20, 31);
    expect(s.state).toBe('over');
    expect(s.onTrack).toBe(false);
    expect(s.leftMinor).toBe(-80_000);
    expect(s.fraction).toBeCloseTo(1.08);
    expect(s.dailyMinor).toBe(0);
  });

  it('spending exactly the budget is not over, but leaves nothing', () => {
    const s = budgetStatus(1_000_000, 1_000_000, 31, 31);
    expect(s.state).toBe('under');
    expect(s.leftMinor).toBe(0);
    expect(s.dailyMinor).toBe(0);
    expect(s.fraction).toBe(1);
  });

  it('on day 1 the pace is a month of today', () => {
    const s = budgetStatus(50_000, 1_000_000, 1, 31);
    expect(s.paceMinor).toBe(1_550_000);
    expect(s.state).toBe('edge');
    expect(s.daysLeft).toBe(31);
    expect(s.expectedFraction).toBeCloseTo(1 / 31);
  });

  it('on the last day everything left is for today', () => {
    const s = budgetStatus(900_000, 1_000_000, 30, 30);
    expect(s.daysLeft).toBe(1);
    expect(s.dailyMinor).toBe(100_000);
    expect(s.paceMinor).toBe(900_000);
    expect(s.expectedFraction).toBe(1);
  });

  it('with no spending, the whole budget is left and on track', () => {
    const s = budgetStatus(0, 600_000, 10, 30);
    expect(s.state).toBe('under');
    expect(s.fraction).toBe(0);
    expect(s.paceMinor).toBe(0);
    expect(s.dailyMinor).toBe(28_500); // ₹6,000 over 21 days ≈ ₹285.71
  });

  it('keeps paise when there is less than one unit a day', () => {
    expect(budgetStatus(0, 150, 1, 30).dailyMinor).toBe(5);
  });

  it('handles a zero budget', () => {
    expect(budgetStatus(0, 0, 5, 30)).toMatchObject({ fraction: 0, state: 'under', leftMinor: 0 });
    expect(budgetStatus(100, 0, 5, 30)).toMatchObject({
      fraction: 1,
      state: 'over',
      leftMinor: -100,
      dailyMinor: 0,
    });
  });

  it('clamps days outside the month', () => {
    expect(budgetStatus(100, 1000, 0, 30).daysLeft).toBe(30);
    expect(budgetStatus(100, 1000, 40, 30).daysLeft).toBe(1);
    expect(budgetStatus(100, 1000, 1, 0).daysLeft).toBe(1);
  });
});

describe('wholePercents', () => {
  it('adds up to 100 by largest remainder', () => {
    expect(wholePercents([1, 1, 1])).toEqual([34, 33, 33]);
    expect(wholePercents([2, 1, 1, 1, 1, 1, 1])).toEqual([25, 13, 13, 13, 12, 12, 12]);
    expect(wholePercents([5000, 3333, 1667])).toEqual([50, 33, 17]);
  });

  it('gives the leftover point to the largest remainder, not the first', () => {
    // 10.5, 20.4, 69.1 → floors 10 + 20 + 69 = 99; the extra point goes to 10.5.
    expect(wholePercents([105, 204, 691])).toEqual([11, 20, 69]);
  });

  it('is all zeros with nothing to share', () => {
    expect(wholePercents([])).toEqual([]);
    expect(wholePercents([0, 0])).toEqual([0, 0]);
  });
});

describe('spendingByCategory', () => {
  const december = monthOf(new Date(2026, 11, 18));
  const november = monthOf(new Date(2026, 11, 18), -1);
  const dec = (day: number) => new Date(2026, 11, day, 12).toISOString();
  const nov = (day: number) => new Date(2026, 10, day, 12).toISOString();

  const expenses = [
    expense(60_000, 'food', dec(2)),
    expense(90_000, 'food', dec(5), ['me', 'aman', 'riya']), // my share: ₹300
    expense(120_000, 'travel', dec(3)),
    expense(30_000, 'bills', dec(10)),
    expense(50_000, 'shopping', dec(12), ['aman', 'riya']), // not mine
    expense(40_000, 'food', nov(20)),
    expense(200_000, 'travel', nov(8)),
    expense(10_000, 'stay', nov(9)),
    expense(99_900, 'fun', '2026-10-15T12:00:00.000Z'), // outside both
  ];

  it('totals my share by kind, largest first, with counts and percents that add to 100', () => {
    const b = spendingByCategory('me', expenses, december);
    expect(b.totalMinor).toBe(240_000);
    expect(b.count).toBe(4);
    expect(b.rows.map((r) => [r.category, r.minor, r.count, r.percent])).toEqual([
      ['travel', 120_000, 1, 50],
      ['food', 90_000, 2, 38],
      ['bills', 30_000, 1, 12],
    ]);
    expect(b.rows.reduce((s, r) => s + r.percent, 0)).toBe(100);
    expect(b.top?.category).toBe('travel');
  });

  it('without a previous range there is nothing to compare', () => {
    const b = spendingByCategory('me', expenses, december);
    expect(b.previousTotalMinor).toBeNull();
    expect(b.changes).toEqual([]);
    expect(b.rows.every((r) => r.previousMinor === 0)).toBe(true);
  });

  it('compares each kind with the previous range, largest move first', () => {
    const b = spendingByCategory('me', expenses, december, november);
    expect(b.previousTotalMinor).toBe(250_000);
    expect(b.rows.find((r) => r.category === 'food')?.previousMinor).toBe(40_000);
    expect(b.changes).toEqual([
      { category: 'travel', deltaMinor: -80_000 },
      { category: 'food', deltaMinor: 50_000 },
      { category: 'bills', deltaMinor: 30_000 },
      { category: 'stay', deltaMinor: -10_000 },
    ]);
  });

  it('is empty for a month with no spending of mine', () => {
    const b = spendingByCategory('me', expenses, monthOf(new Date(2026, 8, 1)));
    expect(b).toMatchObject({ totalMinor: 0, count: 0, rows: [], top: null });
  });

  it('keeps the order of kinds on a tie', () => {
    const tie = [expense(100, 'shopping', dec(1)), expense(100, 'food', dec(1))];
    expect(spendingByCategory('me', tie, december).rows.map((r) => r.category)).toEqual([
      'food',
      'shopping',
    ]);
  });
});

describe('monthOf', () => {
  it('moves across years', () => {
    expect(monthOf(new Date(2026, 0, 15), -1)).toEqual({
      from: new Date(2025, 11, 1),
      to: new Date(2026, 0, 1),
    });
    expect(monthOf(new Date(2026, 11, 15), 1).from).toEqual(new Date(2027, 0, 1));
  });
});

describe('comparisonRange', () => {
  it('compares the month in progress with the same days of last month', () => {
    const now = new Date(2026, 11, 18, 9);
    expect(comparisonRange(monthOf(now), now)).toEqual({
      from: new Date(2026, 10, 1),
      to: new Date(2026, 10, 19),
    });
  });

  it('uses all of a shorter last month late in the month', () => {
    const now = new Date(2026, 2, 31, 9);
    expect(comparisonRange(monthOf(now), now)).toEqual({
      from: new Date(2026, 1, 1),
      to: new Date(2026, 2, 1),
    });
  });

  it('compares a finished month with the whole month before it', () => {
    const now = new Date(2026, 11, 18);
    expect(comparisonRange(monthOf(now, -1), now)).toEqual(monthOf(now, -2));
  });

  it('compares a future month with the whole month before it', () => {
    const now = new Date(2026, 11, 18);
    expect(comparisonRange(monthOf(now, 1), now)).toEqual(monthOf(now));
  });
});

describe('monthBar', () => {
  const rows = (pairs: [Category, number][]) =>
    pairs.map(([category, minor]) => ({ category, minor, count: 1, percent: 0, previousMinor: 0 }));

  it('without a budget, the kinds fill the whole track', () => {
    const bar = monthBar(
      rows([
        ['food', 300],
        ['travel', 100],
      ]),
      null,
    );
    expect(bar.filled).toBe(1);
    expect(bar.segments).toEqual([
      { category: 'food', fraction: 0.75 },
      { category: 'travel', fraction: 0.25 },
    ]);
    expect(bar.budgetAt).toBeNull();
  });

  it('under budget, the kinds fill what has been used of it', () => {
    const bar = monthBar(
      rows([
        ['food', 3000],
        ['travel', 1000],
      ]),
      10000,
    );
    expect(bar.filled).toBeCloseTo(0.4);
    expect(bar.segments.map((s) => s.fraction)).toEqual([0.3, 0.1]);
    expect(bar.budgetAt).toBeNull();
  });

  it('over budget, the bar is full and marks where the budget ran out', () => {
    const bar = monthBar(
      rows([
        ['food', 9000],
        ['fun', 3000],
      ]),
      10000,
    );
    expect(bar.filled).toBe(1);
    expect(bar.budgetAt).toBeCloseTo(10000 / 12000);
    expect(bar.segments.map((s) => s.fraction)).toEqual([0.75, 0.25]);
  });

  it('exactly on budget is full with no overflow mark', () => {
    const bar = monthBar(rows([['bills', 5000]]), 5000);
    expect(bar.filled).toBe(1);
    expect(bar.budgetAt).toBeNull();
  });

  it('nothing spent: an empty bar', () => {
    expect(monthBar([], 10000)).toEqual({ segments: [], filled: 0, budgetAt: null });
  });
});

describe('money given or got is not spending', () => {
  it('moves the balance between two people and never the spending', () => {
    const lunch = expense(60000, 'food', '2026-12-05T08:00:00.000Z', ['me', 'piyush']);
    const gave: Settlement = {
      id: 's1',
      fromId: 'me',
      toId: 'piyush',
      amountMinor: 300000,
      groupId: null,
      note: 'Rent share',
      createdAt: '2026-12-06T08:00:00.000Z',
    };
    const month = monthOf(new Date(2026, 11, 10));

    // Lending ₹3,000 when ₹300 was already owed to me: he now owes ₹3,300.
    expect(pairBalance('me', 'piyush', [lunch], []).totalMinor).toBe(30000);
    expect(pairBalance('me', 'piyush', [lunch], [gave]).totalMinor).toBe(330000);

    // Spending reads expenses only: what I gave him adds nothing to it.
    expect(spentBy('me', [lunch], month)).toBe(30000);
    expect(spendingByCategory('me', [lunch], month).totalMinor).toBe(30000);
  });

  it('counted a loan recorded as an expense as spending, which is why Gave exists', () => {
    // The old way: "Lend · Piyush paid · you owe ₹3,000" was a ₹3,000 expense of mine.
    const loan = expense(300000, 'other', '2026-12-06T08:00:00.000Z', ['piyush', 'me']);
    loan.splits = [{ userId: 'me', shareMinor: 300000 }];
    expect(spentBy('me', [loan], monthOf(new Date(2026, 11, 10)))).toBe(300000);
  });
});
