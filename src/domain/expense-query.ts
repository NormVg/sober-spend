import { shareOf } from './balances';
import type { Category, Expense, GroupId, UserId } from './types';

/**
 * Finding expenses: filter the ledger by a date range, kind, person, group and words, newest
 * first, and cut it into pages. Pure, so the history screen and Home agree on what they show.
 *
 * Paging is client-side for now: balances need the whole ledger on the device anyway, so the
 * list only reveals more of what's already loaded. Rendering stays bounded either way.
 */

/** A range of whole days in local time. `from` and `to` are both included; null is open. */
export type DayRange = { from: Date | null; to: Date | null };

export type ExpenseFilter = {
  range?: DayRange;
  /** Kinds to keep. Empty or missing keeps every kind. */
  categories?: readonly Category[];
  /** Only expenses between you and this person (both of you paid or had a share). */
  personId?: UserId | null;
  groupId?: GroupId | null;
  /** Every word must appear in the description, ignoring case and accents. */
  text?: string;
};

export type ExpensePage = {
  /** The first `limit` matches, newest first. */
  items: Expense[];
  /** How many expenses match in all. */
  total: number;
  /** Your share of every match, not just the page. */
  shareMinor: number;
  hasMore: boolean;
};

/** Midnight at the start of `date`'s day, local time. */
export function startOfDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

/** Midnight at the start of the day after `date`, local time. */
export function dayAfter(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + 1);
}

/** A day as `YYYY-MM-DD` in local time, for links. */
export function dayKey(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** Reads `YYYY-MM-DD` as that day at local midnight. Null when it isn't a real date. */
export function parseDayKey(key: string | undefined | null): Date | null {
  const m = key ? /^(\d{4})-(\d{2})-(\d{2})$/.exec(key) : null;
  if (!m) return null;
  const [y, mo, d] = [Number(m[1]), Number(m[2]) - 1, Number(m[3])];
  const date = new Date(y, mo, d);
  return date.getFullYear() === y && date.getMonth() === mo && date.getDate() === d ? date : null;
}

export type RangePreset = 'month' | 'last' | 'three' | 'all';

/** The day range a preset stands for, as of `now`. "Last 3 months" is this month and the two before. */
export function presetRange(preset: RangePreset, now: Date): DayRange {
  const y = now.getFullYear();
  const m = now.getMonth();
  switch (preset) {
    case 'month':
      return { from: new Date(y, m, 1), to: startOfDay(now) };
    case 'last':
      return { from: new Date(y, m - 1, 1), to: new Date(y, m, 0) };
    case 'three':
      return { from: new Date(y, m - 2, 1), to: startOfDay(now) };
    case 'all':
      return { from: null, to: null };
  }
}

/** Puts the edges in order, so a range picked backwards still means the same days. */
export function orderedRange(range: DayRange): DayRange {
  const { from, to } = range;
  if (from && to && from.getTime() > to.getTime()) return { from: to, to: from };
  return range;
}

function fold(text: string): string {
  return text
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .trim();
}

function touches(e: Expense, id: UserId): boolean {
  return e.paidBy === id || e.splits.some((s) => s.userId === id);
}

/** The expenses `me` can see that match `filter`, newest first. */
export function filterExpenses(me: UserId, expenses: Expense[], filter: ExpenseFilter): Expense[] {
  const range = filter.range ? orderedRange(filter.range) : null;
  const fromMs = range?.from ? startOfDay(range.from).getTime() : -Infinity;
  const toMs = range?.to ? dayAfter(range.to).getTime() : Infinity;
  const kinds = filter.categories?.length ? new Set(filter.categories) : null;
  const words = fold(filter.text ?? '')
    .split(/\s+/)
    .filter(Boolean);

  return expenses
    .filter((e) => {
      const at = new Date(e.createdAt).getTime();
      if (at < fromMs || at >= toMs) return false;
      if (kinds && !kinds.has(e.category)) return false;
      if (filter.groupId && e.groupId !== filter.groupId) return false;
      if (filter.personId && !(touches(e, filter.personId) && touches(e, me))) return false;
      if (words.length > 0) {
        const haystack = fold(e.description);
        if (!words.every((w) => haystack.includes(w))) return false;
      }
      return true;
    })
    .sort(
      (a, b) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime() ||
        // Same moment: a steady order, so a page never swaps rows between renders.
        (a.id < b.id ? 1 : a.id > b.id ? -1 : 0),
    );
}

/** One page of matches: the first `limit`, newest first, with the count and your share of all. */
export function queryExpenses(
  me: UserId,
  expenses: Expense[],
  filter: ExpenseFilter,
  limit: number,
): ExpensePage {
  const all = filterExpenses(me, expenses, filter);
  const shown = Math.max(0, limit);
  return {
    items: all.slice(0, shown),
    total: all.length,
    shareMinor: all.reduce((sum, e) => sum + shareOf(e, me), 0),
    hasMore: all.length > shown,
  };
}
