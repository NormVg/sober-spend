import { shareOf } from './balances';
import { CATEGORIES, type Category, type Expense, type UserId } from './types';

/**
 * Budget and spending insights. Pure: every amount is integer minor units, and "spent" always
 * means your share of an expense (what `spentBy` counts), never what you paid or settled.
 */

export type DateRange = { from: Date; to: Date };

/** How a month is going against its budget. */
export type BudgetStatus = {
  spentMinor: number;
  budgetMinor: number;
  /** Spent ÷ budget. Past 1 when over budget. */
  fraction: number;
  /** Where spending should be by today if it ran evenly through the month, 0–1. */
  expectedFraction: number;
  /** Budget minus spent. Negative when over. */
  leftMinor: number;
  /** Where spending is heading by the end of the month at this rate. */
  paceMinor: number;
  /** Not over, and the pace stays within the budget. */
  onTrack: boolean;
  /**
   * `under`: within budget and on pace. `edge`: still within budget, but spending faster than
   * the month (the pace runs over). `over`: spent more than the budget.
   */
  state: 'under' | 'edge' | 'over';
  /** Days left in the month, today included. */
  daysLeft: number;
  /** What can be spent each remaining day to finish on budget. Whole units when there are any. */
  dailyMinor: number;
};

export function budgetStatus(
  spentMinor: number,
  budgetMinor: number,
  dayOfMonth: number,
  daysInMonth: number,
): BudgetStatus {
  const days = Math.max(1, daysInMonth);
  const day = Math.min(days, Math.max(1, dayOfMonth));
  const leftMinor = budgetMinor - spentMinor;
  const daysLeft = days - day + 1;
  const fraction = budgetMinor > 0 ? spentMinor / budgetMinor : spentMinor > 0 ? 1 : 0;
  const paceMinor = Math.round((spentMinor * days) / day);
  const over = spentMinor > budgetMinor;
  const onTrack = !over && paceMinor <= budgetMinor;
  return {
    spentMinor,
    budgetMinor,
    fraction,
    expectedFraction: day / days,
    leftMinor,
    paceMinor,
    onTrack,
    state: over ? 'over' : onTrack ? 'under' : 'edge',
    daysLeft,
    dailyMinor: leftMinor > 0 ? roundDownToWhole(Math.floor(leftMinor / daysLeft)) : 0,
  };
}

/** Rounds down to whole units (₹300, not ₹322.58), unless that would leave nothing. */
function roundDownToWhole(minor: number): number {
  return minor >= 100 ? Math.floor(minor / 100) * 100 : minor;
}

export type CategorySpend = {
  category: Category;
  /** Your share of this kind of expense in the range. */
  minor: number;
  /** Expenses of this kind you had a share in. */
  count: number;
  /** Whole percent of the total. Every row's percent adds up to exactly 100. */
  percent: number;
  /** Your share of this kind in the previous range. 0 without one. */
  previousMinor: number;
};

export type CategoryChange = { category: Category; deltaMinor: number };

export type SpendingBreakdown = {
  totalMinor: number;
  /** Your share of every expense in the range. */
  count: number;
  /** Categories you spent on, largest first. Ties keep the order of `CATEGORIES`. */
  rows: CategorySpend[];
  top: CategorySpend | null;
  /** Total in the previous range, or null when no previous range was given. */
  previousTotalMinor: number | null;
  /**
   * How each category moved against the previous range, largest move first, no zero moves.
   * Includes kinds you spent on only last time (they went down to nothing). Empty without a
   * previous range.
   */
  changes: CategoryChange[];
};

function inRange(expense: Expense, range: DateRange): boolean {
  const at = new Date(expense.createdAt).getTime();
  return at >= range.from.getTime() && at < range.to.getTime();
}

function sharesByCategory(me: UserId, expenses: Expense[], range: DateRange) {
  const minor = new Map<Category, number>();
  const count = new Map<Category, number>();
  for (const e of expenses) {
    if (!inRange(e, range)) continue;
    const share = shareOf(e, me);
    if (share <= 0) continue;
    minor.set(e.category, (minor.get(e.category) ?? 0) + share);
    count.set(e.category, (count.get(e.category) ?? 0) + 1);
  }
  return { minor, count };
}

/**
 * Whole percents of `values` that add up to exactly 100 (largest remainder): each gets its
 * floor, then the points left over go to the largest fractional parts, earliest first on a tie.
 */
export function wholePercents(values: number[]): number[] {
  const total = values.reduce((sum, v) => sum + v, 0);
  if (total <= 0) return values.map(() => 0);
  const exact = values.map((v) => (v * 100) / total);
  const floors = exact.map(Math.floor);
  let left = 100 - floors.reduce((sum, v) => sum + v, 0);
  const order = exact
    .map((v, i) => ({ i, rest: v - Math.floor(v) }))
    .sort((a, b) => b.rest - a.rest || a.i - b.i);
  for (const { i } of order) {
    if (left <= 0) break;
    floors[i] = (floors[i] ?? 0) + 1;
    left--;
  }
  return floors;
}

/** Your spending in `range` by kind, largest first, and how it moved against `previous`. */
export function spendingByCategory(
  me: UserId,
  expenses: Expense[],
  range: DateRange,
  previous?: DateRange,
): SpendingBreakdown {
  const now = sharesByCategory(me, expenses, range);
  const before = previous ? sharesByCategory(me, expenses, previous) : null;

  const spent = CATEGORIES.filter((c) => (now.minor.get(c) ?? 0) > 0).sort(
    (a, b) => (now.minor.get(b) ?? 0) - (now.minor.get(a) ?? 0),
  );
  const percents = wholePercents(spent.map((c) => now.minor.get(c) ?? 0));
  const rows = spent.map((category, i) => ({
    category,
    minor: now.minor.get(category) ?? 0,
    count: now.count.get(category) ?? 0,
    percent: percents[i] ?? 0,
    previousMinor: before?.minor.get(category) ?? 0,
  }));

  const changes: CategoryChange[] = before
    ? CATEGORIES.map((category) => ({
        category,
        deltaMinor: (now.minor.get(category) ?? 0) - (before.minor.get(category) ?? 0),
      }))
        .filter((c) => c.deltaMinor !== 0)
        .sort((a, b) => Math.abs(b.deltaMinor) - Math.abs(a.deltaMinor))
    : [];

  const sum = (m: Map<Category, number>) => [...m.values()].reduce((s, v) => s + v, 0);
  return {
    totalMinor: sum(now.minor),
    count: sum(now.count),
    rows,
    top: rows[0] ?? null,
    previousTotalMinor: before ? sum(before.minor) : null,
    changes,
  };
}

/** The calendar month `offset` months from the one `date` is in (-1: last month). */
export function monthOf(date: Date, offset = 0): DateRange {
  return {
    from: new Date(date.getFullYear(), date.getMonth() + offset, 1),
    to: new Date(date.getFullYear(), date.getMonth() + offset + 1, 1),
  };
}

/**
 * The stretch of last month to compare a month with. A finished month is compared with the
 * whole month before it; the month in progress with the same days of last month (1st to
 * today), so ten days aren't measured against thirty.
 */
export function comparisonRange(month: DateRange, now: Date): DateRange {
  const previous = monthOf(month.from, -1);
  if (now.getTime() >= month.to.getTime() || now.getTime() < month.from.getTime()) return previous;
  const daysInPrevious = new Date(
    previous.from.getFullYear(),
    previous.from.getMonth() + 1,
    0,
  ).getDate();
  const day = Math.min(now.getDate(), daysInPrevious);
  return {
    from: previous.from,
    to: new Date(previous.from.getFullYear(), previous.from.getMonth(), day + 1),
  };
}

export type BarSegment = {
  category: Category;
  /** Share of the whole track, 0–1. */ fraction: number;
};

/**
 * The month as one bar. With a budget the track is the budget, so the segments (your spend by
 * kind) fill as much of it as you've used; once over, the track is what you spent and
 * `budgetAt` marks where the budget ran out. Without a budget the segments fill the track.
 * Fractions add up to `filled`.
 */
export function monthBar(
  rows: readonly CategorySpend[],
  budgetMinor: number | null,
): { segments: BarSegment[]; filled: number; budgetAt: number | null } {
  const total = rows.reduce((sum, r) => sum + r.minor, 0);
  if (total <= 0) return { segments: [], filled: 0, budgetAt: null };
  const budget = budgetMinor && budgetMinor > 0 ? budgetMinor : null;
  const scale = budget === null ? total : Math.max(budget, total);
  return {
    segments: rows.map((r) => ({ category: r.category, fraction: r.minor / scale })),
    filled: total / scale,
    budgetAt: budget !== null && total > budget ? budget / scale : null,
  };
}
