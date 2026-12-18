/**
 * The wishlist's words on the web, the same as the phone app's
 * (src/features/wishlist/words.ts). The rules come from `#domain/wishlist`.
 */
import { budgetStatus } from '#domain/insights';
import { wishlistTotals, type BudgetFit, type WishlistItem } from '#domain/wishlist';
import type { Ledger } from '#domain/types';
import { monthRange, spentBy } from '#domain/balances';

export {
  fitsBudget,
  normalizeLink,
  wantedFor,
  wishlistTotals,
  MAX_WISH_LINK,
  MAX_WISH_NAME,
} from '#domain/wishlist';
export type { WishlistItem } from '#domain/wishlist';

/** Money in a sentence: whole units, exact under one. */
function wholeMoney(minor: number, code: CurrencyCode): string {
  return formatMoney(Math.abs(minor) < 100 ? minor : Math.round(minor / 100) * 100, code);
}

export const thingsCount = (n: number) => `${n} ${n === 1 ? 'thing' : 'things'}`;

/** "3 things · ₹42,000", or "Things to buy later" when it's empty. */
export function wishlistDetail(items: WishlistItem[], code: CurrencyCode): string {
  const { count, priced, totalMinor } = wishlistTotals(items);
  if (count === 0) return 'Things to buy later';
  return priced > 0
    ? `${thingsCount(count)} · ${wholeMoney(totalMinor, code)}`
    : thingsCount(count);
}

/** What's left of this month's budget (your share of the month against it); null without one. */
export function budgetLeft(ledger: Ledger, now = new Date()): number | null {
  const budget = ledger.me.monthlyBudgetMinor ?? null;
  if (!budget) return null;
  const spent = spentBy(ledger.me.id, ledger.expenses, monthRange(now));
  const { day, days } = monthProgress(now);
  return budgetStatus(spent, budget, day, days).leftMinor;
}

/** "fits this month" (mint), or "₹2,100 more than what’s left" (muted). */
export function fitWords(
  fit: BudgetFit | null,
  code: CurrencyCode,
): { text: string; tone: Tone } | null {
  if (!fit) return null;
  if (fit.fits) return { text: 'fits this month', tone: 'owed' };
  return { text: `${wholeMoney(fit.shortMinor, code)} more than what’s left`, tone: 'muted' };
}

/** "₹6,000 left this month". */
export const leftWords = (leftMinor: number, code: CurrencyCode) =>
  leftMinor > 0 ? `${wholeMoney(leftMinor, code)} left this month` : 'Budget used up this month';
