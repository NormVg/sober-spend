import {
  balancesWithEveryone,
  groupNets,
  monthRange,
  pairBalance,
  shareOf,
  spentBy,
  splitEqually,
  splitWithFixed,
} from '../balances';
import type { Expense, Settlement, Split } from '../types';

const sum = (splits: Split[]) => splits.reduce((n, s) => n + s.shareMinor, 0);
const people = (n: number) => Array.from({ length: n }, (_, i) => `p${i}`);

let seq = 0;
function expense(
  paidBy: string,
  amountMinor: number,
  splits: Split[],
  groupId: string | null = null,
): Expense {
  return {
    id: `e${seq++}`,
    description: 'test',
    category: 'other',
    amountMinor,
    paidBy,
    splits,
    groupId,
    createdBy: paidBy,
    createdAt: '2026-12-10T10:00:00.000Z',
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

describe('splitting equally', () => {
  it('gives a single paisa to the first person and nothing to the rest', () => {
    expect(splitEqually(1, ['a', 'b', 'c']).map((s) => s.shareMinor)).toEqual([1, 0, 0]);
  });

  it('gives the whole amount to a single participant', () => {
    expect(splitEqually(99999, ['a'])).toEqual([{ userId: 'a', shareMinor: 99999 }]);
  });

  it('always adds up to the total, for any amount and any number of people', () => {
    for (const n of [1, 2, 3, 7, 13, 50])
      for (const total of [1, 2, 99, 100, 101, 1001, 100001, 999_999_999]) {
        const shares = splitEqually(total, people(n));
        expect(sum(shares)).toBe(total);
        const amounts = shares.map((s) => s.shareMinor);
        // Nobody pays more than a paisa above anyone else.
        expect(Math.max(...amounts) - Math.min(...amounts)).toBeLessThanOrEqual(1);
      }
  });

  it('keeps every share a whole number of paise', () => {
    for (const s of splitEqually(100000, people(7)))
      expect(Number.isInteger(s.shareMinor)).toBe(true);
  });

  it('keeps people in the order given, each once', () => {
    expect(splitEqually(300, ['riya', 'aman', 'zoya']).map((s) => s.userId)).toEqual([
      'riya',
      'aman',
      'zoya',
    ]);
  });
});

describe('splitting with exact amounts', () => {
  it('adds up to the total with exact amounts and odd paise among many people', () => {
    const ids = people(9);
    const result = splitWithFixed(100003, ids, { p0: 12345, p4: 0, p8: 1 });
    if (!result.ok) throw new Error('expected the split to work');
    expect(sum(result.splits)).toBe(100003);
    expect(result.remainderMinor).toBe(100003 - 12346);
    expect(shareOf({ splits: result.splits } as Expense, 'p0')).toBe(12345);
    expect(shareOf({ splits: result.splits } as Expense, 'p4')).toBe(0);
  });

  it('is off by exactly one paisa when exact amounts overshoot by one', () => {
    expect(splitWithFixed(1000, ['a', 'b'], { a: 1001 })).toEqual({
      ok: false,
      reason: 'over',
      differenceMinor: 1,
    });
  });

  it('gives the remainder to the one person without an exact amount', () => {
    const result = splitWithFixed(1000, ['a', 'b', 'c'], { a: 100, b: 200 });
    expect(result.ok && result.splits).toEqual([
      { userId: 'a', shareMinor: 100 },
      { userId: 'b', shareMinor: 200 },
      { userId: 'c', shareMinor: 700 },
    ]);
  });

  it('accepts exact amounts that use up the total, leaving zero for the others', () => {
    const result = splitWithFixed(1000, ['a', 'b', 'c'], { a: 1000 });
    expect(result.ok && result.splits.map((s) => s.shareMinor)).toEqual([1000, 0, 0]);
  });

  it('splits plainly when there are no exact amounts', () => {
    const result = splitWithFixed(1000, ['a', 'b', 'c'], {});
    expect(result.ok && result.splits).toEqual(splitEqually(1000, ['a', 'b', 'c']));
  });
});

describe('a balance between two people', () => {
  it('is the same amount seen from either side, with the sign flipped', () => {
    const expenses = [
      expense('me', 3000, splitEqually(3000, ['me', 'aman', 'riya'])),
      expense('aman', 1001, splitEqually(1001, ['aman', 'me']), 'goa'),
    ];
    const settlements = [settlement('aman', 'me', 250)];
    const mine = pairBalance('me', 'aman', expenses, settlements).totalMinor;
    const theirs = pairBalance('aman', 'me', expenses, settlements).totalMinor;
    expect(mine).toBe(1000 - 500 - 250);
    expect(theirs).toBe(-mine);
  });

  it('comes back to zero after they pay back exactly what they owe', () => {
    const expenses = [expense('me', 100001, splitEqually(100001, ['me', 'aman', 'riya']))];
    const owed = pairBalance('me', 'aman', expenses, []).totalMinor;
    expect(owed).toBe(33334);
    expect(pairBalance('me', 'aman', expenses, [settlement('aman', 'me', owed)]).totalMinor).toBe(
      0,
    );
  });

  it('nets a payment made outside any group against a debt inside a group', () => {
    const inGoa = expense('aman', 2000, splitEqually(2000, ['me', 'aman']), 'goa');
    const result = pairBalance('me', 'aman', [inGoa], [settlement('me', 'aman', 1000)]);
    expect(result.totalMinor).toBe(0);
    // Per group it still shows where the money came from and went.
    expect(result.byGroup.get('goa')).toBe(-1000);
    expect(result.byGroup.get(null)).toBe(1000);
  });

  it('combines several groups and direct expenses into one balance per person', () => {
    const expenses = [
      expense('me', 900, splitEqually(900, ['me', 'aman', 'riya']), 'flat'),
      expense('aman', 4000, splitEqually(4000, ['me', 'aman']), 'goa'),
      expense('me', 1500, [
        { userId: 'me', shareMinor: 500 },
        { userId: 'aman', shareMinor: 1000 },
      ]),
    ];
    const result = pairBalance('me', 'aman', expenses, []);
    expect(Object.fromEntries(result.byGroup)).toEqual({ flat: 300, goa: -2000, null: 1000 });
    expect(result.totalMinor).toBe(300 - 2000 + 1000);
  });

  it('leaves out groups where nothing is owed between the two', () => {
    const riyaPaid = expense('riya', 900, splitEqually(900, ['me', 'aman', 'riya']), 'flat');
    expect(pairBalance('me', 'aman', [riyaPaid], []).byGroup.size).toBe(0);
  });

  it('ignores a personal expense', () => {
    const lunch = expense('me', 25000, [{ userId: 'me', shareMinor: 25000 }]);
    expect(pairBalance('me', 'aman', [lunch], []).totalMinor).toBe(0);
  });
});

describe('balances with everyone', () => {
  it('never lists me against myself', () => {
    const balances = balancesWithEveryone('me', ['me', 'aman'], [], []);
    expect([...balances.keys()]).toEqual(['aman']);
    expect(balances.get('aman')).toBe(0);
  });
});

describe('positions inside a group', () => {
  it('always sum to zero, however the expenses split', () => {
    const members = people(5);
    const expenses = [
      expense('p0', 100001, splitEqually(100001, members), 'g'),
      expense('p3', 777, splitEqually(777, ['p1', 'p3', 'p4']), 'g'),
    ];
    const nets = groupNets(members, expenses, [settlement('p1', 'p0', 12345, 'g')]);
    expect([...nets.values()].reduce((a, b) => a + b, 0)).toBe(0);
  });

  it('starts everyone at zero, including members with no activity', () => {
    expect(Object.fromEntries(groupNets(['a', 'b'], [], []))).toEqual({ a: 0, b: 0 });
  });

  it('settles a debtor to zero once they pay the payer back', () => {
    const e = expense('a', 1000, splitEqually(1000, ['a', 'b']), 'g');
    const nets = groupNets(['a', 'b'], [e], [settlement('b', 'a', 500, 'g')]);
    expect(Object.fromEntries(nets)).toEqual({ a: 0, b: 0 });
  });
});

describe('spending in a month', () => {
  it('runs from the first of the month up to, not including, the first of the next', () => {
    const { from, to } = monthRange(new Date(2026, 11, 18, 15, 30));
    expect(from).toEqual(new Date(2026, 11, 1));
    expect(to).toEqual(new Date(2027, 0, 1));
  });

  it('handles February in a leap year', () => {
    const { from, to } = monthRange(new Date(2028, 1, 29));
    expect(from).toEqual(new Date(2028, 1, 1));
    expect(to).toEqual(new Date(2028, 2, 1));
  });

  it('counts an expense at the very start of the month and not one at the start of the next', () => {
    const range = monthRange(new Date(2026, 11, 18));
    const mine = [{ userId: 'me', shareMinor: 100 }];
    const at = (d: Date) => ({ ...expense('me', 100, mine), createdAt: d.toISOString() });
    const first = at(new Date(2026, 11, 1, 0, 0, 0));
    const next = at(new Date(2027, 0, 1, 0, 0, 0));
    const lastMoment = at(new Date(2026, 11, 31, 23, 59, 59));
    expect(spentBy('me', [first, next, lastMoment], range)).toBe(200);
  });

  it('counts only my share, not what I paid for others', () => {
    const dinner = expense('me', 3000, splitEqually(3000, ['me', 'aman', 'riya']));
    expect(spentBy('me', [dinner])).toBe(1000);
    expect(spentBy('zoya', [dinner])).toBe(0);
  });
});
