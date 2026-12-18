import type { ColorName } from '@/constants/theme';
import type { BudgetStatus, SpendingBreakdown } from '@/domain/insights';
import { CATEGORY_META } from '@/features/ledger/categories';
import type { CurrencyCode } from '@/features/settings/currency';
import { formatMoney } from '@/lib/money';

/**
 * The budget in plain words: what's left and what that means a day, or how far over.
 * `pace` is a second line, only while spending runs ahead of the month.
 */
export function budgetWords(
  s: BudgetStatus,
  code: CurrencyCode,
  month: string,
): { line: string; color: ColorName; pace: string | null } {
  const money = (minor: number) => formatMoney(minor, code);
  if (s.state === 'over')
    return {
      line: `${money(-s.leftMinor)} over your ${money(s.budgetMinor)} budget`,
      color: 'owe',
      pace: null,
    };
  if (s.leftMinor === 0)
    return {
      line: `You’ve used all of your ${money(s.budgetMinor)} budget`,
      color: 'muted',
      pace: null,
    };
  return {
    line:
      s.daysLeft === 1
        ? `${money(s.leftMinor)} left for today`
        : `${money(s.leftMinor)} left · about ${money(s.dailyMinor)} a day for ${s.daysLeft} days`,
    color: 'muted',
    pace:
      s.state === 'edge'
        ? `At this pace, about ${money(s.paceMinor)} by the end of ${month}`
        : null,
  };
}

/** What a screen reader says for the meter: the numbers, with the currency. */
export function budgetLabel(s: BudgetStatus, code: CurrencyCode, month: string): string {
  const money = (minor: number) => formatMoney(minor, code);
  const words = budgetWords(s, code, month);
  return [`Budget: ${money(s.spentMinor)} of ${money(s.budgetMinor)} spent`, words.line, words.pace]
    .filter(Boolean)
    .join('. ');
}

/**
 * One or two sentences on how a month compares with the one before: the total, then the kind
 * that moved the most. `inProgress`: the month isn't over, so it's compared with the same days.
 */
export function comparisonWords(
  b: SpendingBreakdown,
  code: CurrencyCode,
  previousMonth: string,
  inProgress: boolean,
): string[] {
  if (b.previousTotalMinor === null) return [];
  const money = (minor: number) => formatMoney(minor, code);
  const when = inProgress ? `by this day in ${previousMonth}` : `in ${previousMonth}`;
  const delta = b.totalMinor - b.previousTotalMinor;

  const sentences = [
    b.previousTotalMinor === 0
      ? `You hadn’t spent anything ${when}.`
      : delta > 0
        ? `That’s ${money(delta)} more than ${when}.`
        : delta < 0
          ? `That’s ${money(-delta)} less than ${when}.`
          : `The same as ${when}.`,
  ];

  const biggest = b.changes[0];
  // With nothing last month, every kind is "up" by all of it: the first sentence says enough.
  if (biggest && b.previousTotalMinor > 0) {
    const label = CATEGORY_META[biggest.category].label;
    const verb = inProgress ? 'is' : 'was';
    sentences.push(
      `${label} ${verb} ${biggest.deltaMinor > 0 ? 'up' : 'down'} ${money(Math.abs(biggest.deltaMinor))} on ${previousMonth}.`,
    );
  }
  return sentences;
}
