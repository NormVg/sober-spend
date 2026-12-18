import { splitEqually } from '../balances';
import {
  dayKey,
  filterExpenses,
  orderedRange,
  parseDayKey,
  presetRange,
  queryExpenses,
} from '../expense-query';
import type { Category, Expense } from '../types';

let seq = 0;
function expense(
  at: Date,
  opts: {
    amountMinor?: number;
    category?: Category;
    people?: string[];
    groupId?: string | null;
    description?: string;
  } = {},
): Expense {
  const people = opts.people ?? ['me'];
  const amountMinor = opts.amountMinor ?? 1000;
  return {
    id: `e${String(seq++).padStart(3, '0')}`,
    description: opts.description ?? 'Lunch',
    amountMinor,
    category: opts.category ?? 'food',
    paidBy: people[0] ?? 'me',
    splits: splitEqually(amountMinor, people),
    groupId: opts.groupId ?? null,
    createdBy: 'me',
    createdAt: at.toISOString(),
  };
}

// Local times throughout: the range edges are local days.
const day = (d: number, h = 12, m = 0) => new Date(2026, 11, d, h, m);

describe('filterExpenses: date range', () => {
  const early = expense(day(3, 0, 0)); // the first moment of the 3rd
  const late = expense(day(10, 23, 59)); // the last minute of the 10th
  const after = expense(day(11, 0, 0)); // midnight starting the 11th
  const before = expense(day(2, 23, 59));
  const all = [before, early, late, after];

  it('includes the whole "to" day and the start of the "from" day, in local time', () => {
    const got = filterExpenses('me', all, { range: { from: day(3), to: day(10) } });
    expect(got.map((e) => e.id)).toEqual([late.id, early.id]);
  });

  it('treats a missing edge as open', () => {
    expect(filterExpenses('me', all, { range: { from: day(10), to: null } })).toHaveLength(2);
    expect(filterExpenses('me', all, { range: { from: null, to: day(2) } })).toEqual([before]);
    expect(filterExpenses('me', all, { range: { from: null, to: null } })).toHaveLength(4);
  });

  it('reads a range picked backwards in order', () => {
    const got = filterExpenses('me', all, { range: { from: day(10), to: day(3) } });
    expect(got).toHaveLength(2);
    expect(orderedRange({ from: day(10), to: day(3) })).toEqual({ from: day(3), to: day(10) });
  });

  it('a single day is that day only', () => {
    expect(filterExpenses('me', all, { range: { from: day(3), to: day(3) } })).toEqual([early]);
  });
});

describe('filterExpenses: kind, person, group, words', () => {
  const food = expense(day(1), { category: 'food', description: 'Dosa at Café Madras' });
  const taxi = expense(day(2), { category: 'travel', people: ['me', 'asha'], groupId: 'g1' });
  const asharent = expense(day(3), { category: 'stay', people: ['asha', 'ravi'], groupId: 'g1' });
  const withRavi = expense(day(4), { category: 'fun', people: ['ravi', 'me'] });
  const all = [food, taxi, asharent, withRavi];

  it('keeps only the chosen kinds; none chosen keeps all', () => {
    expect(filterExpenses('me', all, { categories: ['travel', 'fun'] })).toEqual([withRavi, taxi]);
    expect(filterExpenses('me', all, { categories: [] })).toHaveLength(4);
  });

  it('a person means expenses between you and them', () => {
    // asha is in asharent, but you aren't: it isn't between you two.
    expect(filterExpenses('me', all, { personId: 'asha' })).toEqual([taxi]);
    expect(filterExpenses('me', all, { personId: 'ravi' })).toEqual([withRavi]);
  });

  it('a group keeps its expenses only', () => {
    expect(filterExpenses('me', all, { groupId: 'g1' })).toEqual([asharent, taxi]);
  });

  it('matches every word of the search, ignoring case and accents', () => {
    expect(filterExpenses('me', all, { text: 'cafe DOSA' })).toEqual([food]);
    expect(filterExpenses('me', all, { text: 'dosa pizza' })).toEqual([]);
    expect(filterExpenses('me', all, { text: '   ' })).toHaveLength(4);
  });

  it('combines filters', () => {
    expect(
      filterExpenses('me', all, { groupId: 'g1', categories: ['travel'], personId: 'asha' }),
    ).toEqual([taxi]);
  });
});

describe('queryExpenses', () => {
  const many = Array.from({ length: 120 }, (_, i) =>
    expense(new Date(2026, 0, 1, 0, i), { amountMinor: 100, people: ['me', 'asha'] }),
  );

  it('sorts newest first and returns a page with the total and your share of all of it', () => {
    const page = queryExpenses('me', many, {}, 50);
    expect(page.items).toHaveLength(50);
    expect(page.items[0]?.createdAt).toBe(many[119]?.createdAt);
    expect(page.total).toBe(120);
    expect(page.hasMore).toBe(true);
    // Each is ₹1 split two ways: 50 paise yours, over all 120, not just the page.
    expect(page.shareMinor).toBe(120 * 50);
  });

  it('the last page has nothing more', () => {
    const page = queryExpenses('me', many, {}, 150);
    expect(page.items).toHaveLength(120);
    expect(page.hasMore).toBe(false);
  });

  it('keeps a steady order for expenses at the same moment', () => {
    const at = day(5);
    const same = [expense(at), expense(at), expense(at)];
    const a = queryExpenses('me', same, {}, 3).items.map((e) => e.id);
    const b = queryExpenses('me', [...same].reverse(), {}, 3).items.map((e) => e.id);
    expect(a).toEqual(b);
  });
});

describe('presets and day keys', () => {
  const now = new Date(2026, 11, 18, 15, 30);

  it('maps each preset to whole days', () => {
    expect(presetRange('month', now)).toEqual({
      from: new Date(2026, 11, 1),
      to: new Date(2026, 11, 18),
    });
    expect(presetRange('last', now)).toEqual({
      from: new Date(2026, 10, 1),
      to: new Date(2026, 10, 30),
    });
    expect(presetRange('three', now)).toEqual({
      from: new Date(2026, 9, 1),
      to: new Date(2026, 11, 18),
    });
    expect(presetRange('all', now)).toEqual({ from: null, to: null });
  });

  it('crosses the year for last month in January', () => {
    expect(presetRange('last', new Date(2027, 0, 5))).toEqual({
      from: new Date(2026, 11, 1),
      to: new Date(2026, 11, 31),
    });
  });

  it('round-trips a day key and rejects dates that do not exist', () => {
    expect(dayKey(new Date(2026, 1, 3))).toBe('2026-02-03');
    expect(parseDayKey('2026-02-03')).toEqual(new Date(2026, 1, 3));
    expect(parseDayKey('2026-02-30')).toBeNull();
    expect(parseDayKey('03/02/2026')).toBeNull();
    expect(parseDayKey(undefined)).toBeNull();
  });
});
