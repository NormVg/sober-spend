import { formatDay, groupByDay, monthName, monthProgress } from '../dates';

// Local wall-clock times, so the tests mean the same thing in any time zone.
const at = (y: number, m: number, d: number, h = 12, min = 0) =>
  new Date(y, m - 1, d, h, min).toISOString();

beforeEach(() => {
  jest.useFakeTimers();
  jest.setSystemTime(new Date(2026, 11, 18, 9, 30)); // Fri 18 Dec 2026, 9:30
});

afterEach(() => {
  jest.useRealTimers();
});

describe('day headings', () => {
  it('calls anything earlier today “Today”, even just after midnight', () => {
    expect(formatDay(at(2026, 12, 18, 0, 1))).toBe('Today');
    expect(formatDay(at(2026, 12, 18, 9, 0))).toBe('Today');
  });

  it('calls the day before “Yesterday”, right up to midnight', () => {
    expect(formatDay(at(2026, 12, 17, 23, 59))).toBe('Yesterday');
    expect(formatDay(at(2026, 12, 17, 0, 0))).toBe('Yesterday');
  });

  it('knows yesterday across a month boundary', () => {
    jest.setSystemTime(new Date(2027, 0, 1, 8, 0));
    expect(formatDay(at(2026, 12, 31, 22, 0))).toBe('Yesterday');
  });

  it('writes older days as a date with the day of the month', () => {
    const title = formatDay(at(2026, 12, 8));
    expect(title).not.toMatch(/Today|Yesterday/);
    expect(title).toMatch(/\b8\b/);
    expect(title).toMatch(/Dec/);
  });
});

describe('grouping a list by day', () => {
  it('puts each day’s items under one heading, newest day first, in their order', () => {
    const items = [
      { id: 'a', at: at(2026, 12, 18, 9) },
      { id: 'b', at: at(2026, 12, 18, 1) },
      { id: 'c', at: at(2026, 12, 17, 20) },
      { id: 'd', at: at(2026, 12, 2, 10) },
      { id: 'e', at: at(2026, 12, 2, 9) },
    ];
    const sections = groupByDay(items, (i) => i.at);
    expect(sections.map((s) => s.data.map((i) => i.id))).toEqual([['a', 'b'], ['c'], ['d', 'e']]);
    expect(sections[0]?.title).toBe('Today');
    expect(sections[1]?.title).toBe('Yesterday');
  });

  it('gives every section a distinct key', () => {
    const items = [at(2026, 12, 18), at(2026, 11, 18), at(2025, 12, 18)];
    const keys = groupByDay(items, (i) => i).map((s) => s.key);
    expect(new Set(keys).size).toBe(3);
  });

  it('returns no sections for an empty list', () => {
    expect(groupByDay([], (i: string) => i)).toEqual([]);
  });
});

describe('the month so far', () => {
  it('says how far through the month a day is', () => {
    expect(monthProgress(new Date(2026, 11, 18))).toEqual({ day: 18, days: 31, fraction: 18 / 31 });
  });

  it('knows February has 29 days in a leap year and 28 otherwise', () => {
    expect(monthProgress(new Date(2028, 1, 29))).toMatchObject({ days: 29, fraction: 1 });
    expect(monthProgress(new Date(2027, 1, 14))).toMatchObject({ days: 28, fraction: 0.5 });
  });

  it('uses today when no date is given', () => {
    expect(monthProgress()).toMatchObject({ day: 18, days: 31 });
  });

  it('names the month in full', () => {
    expect(monthName(new Date(2026, 1, 3))).toBe('February');
    expect(monthName()).toBe('December');
  });
});
