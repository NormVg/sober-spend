import { router } from 'expo-router';

import { LedgerRow } from '@/components/ledger-row';
import { CategoryMark } from '@/components/category-mark';
import type { Expense, Ledger } from '@/domain/types';
import { useCurrency } from '@/features/settings/currency';
import { formatDay } from '@/lib/dates';
import { formatMoney } from '@/lib/money';

import { firstName, impactOf } from './derive';

/**
 * One expense as a ledger line, from the signed-in user's side: what, its kind and
 * where, the amount, and in words what it means for you (lent / owe / someone else's).
 */
export function ExpenseRow({
  expense,
  ledger,
  showDate = false,
  index,
}: {
  expense: Expense;
  ledger: Ledger;
  showDate?: boolean;
  index?: number;
}) {
  const currency = useCurrency();
  const me = ledger.me.id;
  const impact = impactOf(expense, me);
  const others = expense.splits.map((s) => s.userId).filter((id) => id !== me);
  const money = (minor: number) => formatMoney(minor, currency.code);

  const where = expense.groupId
    ? (ledger.groups.find((g) => g.id === expense.groupId)?.name ?? 'Group')
    : others.length === 0
      ? 'Just you'
      : `with ${others.map((id) => firstName(ledger.users[id], me)).join(', ')}`;
  // Who put it in, when it wasn't you.
  const adder = expense.createdBy === me ? null : firstName(ledger.users[expense.createdBy], me);
  const meta = [
    where,
    adder ? `${adder} added` : null,
    showDate ? formatDay(expense.createdAt) : null,
  ]
    .filter(Boolean)
    .join(' · ');

  const note =
    impact.kind === 'lent'
      ? { text: `you lent ${money(impact.amountMinor)}`, color: 'owed' as const }
      : impact.kind === 'borrowed'
        ? { text: `you owe ${money(impact.amountMinor)}`, color: 'owe' as const }
        : impact.kind === 'not_involved'
          ? { text: `${firstName(ledger.users[expense.paidBy], me)} paid`, color: 'faint' as const }
          : undefined;

  return (
    <LedgerRow
      minor={expense.amountMinor}
      title={expense.description}
      meta={<CategoryMark category={expense.category}>{meta}</CategoryMark>}
      note={note}
      index={index}
      onPress={() => router.push(`/expense/${expense.id}`)}
    />
  );
}
