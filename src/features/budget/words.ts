import type { ColorName } from '@/constants/theme';
import type { BudgetStatus, SpendingBreakdown } from '@/domain/insights';
import { CATEGORY_META } from '@/features/ledger/categories';
import type { CurrencyCode } from '@/features/settings/currency';
import { formatMoney } from '@/lib/money';

/**
 * Money in a sentence: whole units (₹3,740, not ₹3,740.11). Numerals keep the paise. Under one
 * unit it stays exact, so a sentence never says ₹0 about something that isn’t nothing.
 */
export function wholeMoney(minor: number, code: CurrencyCode): string {
  return formatMoney(Math.abs(minor) < 100 ? minor : Math.round(minor / 100) * 100, code);
}

/** The bar's right-hand label: "₹6,189 of ₹10,000". */
export function budgetAmounts(s: BudgetStatus, code: CurrencyCode): string {
  return `${wholeMoney(s.spentMinor, code)} of ${wholeMoney(s.budgetMinor, code)}`;
}

/**
 * The one line under the bar: what's left and what that allows a day, how far over, or, when
 * spending runs ahead of the month, where it lands at this rate. `monthEnd` is "31 Dec".
 */
export function budgetWords(
  s: BudgetStatus,
  code: CurrencyCode,
  monthEnd: string,
): { line: string; color: ColorName } {
  const money = (minor: number) => wholeMoney(minor, code);
  if (s.state === 'over') return { line: `${money(-s.leftMinor)} over budget`, color: 'owe' };
  if (s.leftMinor === 0) return { line: `${money(s.budgetMinor)} budget used up`, color: 'muted' };
  if (s.state === 'edge')
    return {
      line: `Spending fast: ${money(s.paceMinor)} by ${monthEnd} at this rate`,
      color: 'text',
    };
  return {
    line:
      s.daysLeft === 1
        ? `${money(s.leftMinor)} left today`
        : `${money(s.leftMinor)} left · ${money(s.dailyMinor)} a day`,
    color: 'muted',
  };
}

/** What a screen reader says for the budget: the exact numbers, with the currency. */
export function budgetLabel(s: BudgetStatus, code: CurrencyCode, monthEnd: string): string {
  const money = (minor: number) => formatMoney(minor, code);
  return [
    `Budget ${money(s.budgetMinor)}`,
    `spent ${money(s.spentMinor)}`,
    s.leftMinor >= 0 ? `${money(s.leftMinor)} left` : `${money(-s.leftMinor)} over`,
    s.state === 'edge' ? budgetWords(s, code, monthEnd).line : null,
  ]
    .filter(Boolean)
    .join(', ');
}

/**
 * Short lines on how a month compares with the one before: the total, then the kind that
 * moved the most. `inProgress`: the month isn't over, so it's set against the same days of
 * last month. `firstMonth`: there's nothing earlier to compare with at all.
 */
export function comparisonWords(
  b: SpendingBreakdown,
  code: CurrencyCode,
  previousMonth: string,
  inProgress: boolean,
  firstMonth: boolean,
): string[] {
  if (b.previousTotalMinor === null) return [];
  if (firstMonth) return ['First month here: nothing to compare yet'];
  const money = (minor: number) => wholeMoney(minor, code);
  const than = inProgress ? `by this day in ${previousMonth}` : previousMonth;
  if (b.previousTotalMinor === 0)
    return [inProgress ? `Nothing spent ${than}` : `Nothing spent in ${previousMonth}`];

  const delta = b.totalMinor - b.previousTotalMinor;
  const lines = [
    delta > 0
      ? `${money(delta)} more than ${than}`
      : delta < 0
        ? `${money(-delta)} less than ${than}`
        : `Same as ${than}`,
  ];
  const biggest = b.changes[0];
  if (biggest) {
    const label = CATEGORY_META[biggest.category].label;
    const amount = money(Math.abs(biggest.deltaMinor));
    lines.push(`${label}: ${amount} ${biggest.deltaMinor > 0 ? 'more' : 'less'} than ${than}`);
  }
  return lines;
}

/** The last day of `date`'s month, short: "31 Dec". */
export function monthEndLabel(date = new Date()): string {
  return new Date(date.getFullYear(), date.getMonth() + 1, 0).toLocaleDateString(undefined, {
    day: 'numeric',
    month: 'short',
  });
}
