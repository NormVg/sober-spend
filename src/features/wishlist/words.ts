import type { ColorName } from '@/constants/theme';
import { monthRange, spentBy } from '@/domain/balances';
import { budgetStatus } from '@/domain/insights';
import type { Ledger } from '@/domain/types';
import { wishlistTotals, type BudgetFit, type WishlistItem } from '@/domain/wishlist';
import { wholeMoney } from '@/features/budget/words';
import type { CurrencyCode } from '@/features/settings/currency';
import { monthProgress } from '@/lib/dates';

/** "1 thing", "3 things". */
export function thingsCount(n: number): string {
  return `${n} ${n === 1 ? 'thing' : 'things'}`;
}

/** The You row's detail: "3 things · ₹42,000", or "Things to buy later" when it's empty. */
export function wishlistDetail(items: WishlistItem[], code: CurrencyCode): string {
  const { count, priced, totalMinor } = wishlistTotals(items);
  if (count === 0) return 'Things to buy later';
  return priced > 0
    ? `${thingsCount(count)} · ${wholeMoney(totalMinor, code)}`
    : thingsCount(count);
}

/**
 * What's left of this month's budget, from the same numbers Home uses (your share of this
 * month's spending against the private monthly budget). Null without a budget.
 */
export function budgetLeft(ledger: Ledger, now = new Date()): number | null {
  const budget = ledger.me.monthlyBudgetMinor ?? null;
  if (!budget) return null;
  const spent = spentBy(ledger.me.id, ledger.expenses, monthRange(now));
  const progress = monthProgress(now);
  return budgetStatus(spent, budget, progress.day, progress.days).leftMinor;
}

/** The note under a price: "fits this month", or "₹2,100 more than what’s left". */
export function fitWords(
  fit: BudgetFit | null,
  code: CurrencyCode,
): { text: string; color: ColorName } | null {
  if (!fit) return null;
  if (fit.fits) return { text: 'fits this month', color: 'owed' };
  return { text: `${wholeMoney(fit.shortMinor, code)} more than what’s left`, color: 'muted' };
}
