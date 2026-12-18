import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { useLedger } from '@/api';
import { ActionRow } from '@/components/action-row';
import { CategoryRow } from '@/components/category-bars';
import { Hero } from '@/components/hero';
import { Icon } from '@/components/icon';
import { MonthBar } from '@/components/month-bar';
import { Refresh } from '@/components/refresh';
import { EmptyState, ErrorState, Loading } from '@/components/screen';
import { SectionLabel } from '@/components/section-label';
import { SheetHeader } from '@/components/sheet-header';
import { Text } from '@/components/text';
import { Colors, Spacing } from '@/constants/theme';
import { dayKey } from '@/domain/expense-query';
import { budgetStatus, comparisonRange, monthOf, spendingByCategory } from '@/domain/insights';
import { comparisonWords, monthEndLabel } from '@/features/budget/words';
import { CATEGORY_META } from '@/features/ledger/categories';
import { CategoryMark } from '@/components/category-mark';
import { LedgerRow } from '@/components/ledger-row';
import { dayOf, monthlyCost, perMonth, renewalWords, yearlyCost } from '@/domain/subscriptions';
import { formatMoney } from '@/lib/money';
import { useCurrency } from '@/features/settings/currency';
import { monthName, monthProgress } from '@/lib/dates';

/**
 * Where it went: one month of your spending by kind, largest first, how it compares with
 * the month before, and the budget while it's the month in progress. Steps back through
 * earlier months.
 */
export default function InsightsScreen() {
  const currency = useCurrency();
  const { data: ledger, error, isPending, refetch } = useLedger();
  // 0: this month, -1: last month, and so on.
  const [offset, setOffset] = useState(0);

  const now = new Date();
  const month = monthOf(now, offset);
  const title =
    month.from.getFullYear() === now.getFullYear()
      ? monthName(month.from)
      : `${monthName(month.from)} ${month.from.getFullYear()}`;

  if (isPending)
    return (
      <View style={styles.sheet}>
        <SheetHeader title={title} />
        <Loading rows={5} />
      </View>
    );
  if (error)
    return (
      <View style={styles.sheet}>
        <SheetHeader title={title} />
        <ErrorState error={error} onRetry={() => void refetch()} />
      </View>
    );

  const me = ledger.me.id;
  const inProgress = offset === 0;
  const breakdown = spendingByCategory(me, ledger.expenses, month, comparisonRange(month, now));
  const previousName = monthName(monthOf(month.from, -1).from);

  // Step back only as far as your first expense.
  const first = ledger.expenses.reduce<number | null>((min, e) => {
    const at = new Date(e.createdAt).getTime();
    return min === null || at < min ? at : min;
  }, null);
  const canGoBack = first !== null && first < month.from.getTime();
  const comparison = comparisonWords(
    breakdown,
    currency.code,
    previousName,
    inProgress,
    !canGoBack,
  );
  const budget = ledger.me.monthlyBudgetMinor ?? null;
  // What renews: the cost a month and a year, and the three that cost the most.
  const subscriptions = (ledger.subscriptions ?? []).filter((s) => !s.paused);
  const topSubscriptions = [...subscriptions]
    .sort((a, b) => perMonth(b) - perMonth(a) || a.name.localeCompare(b.name))
    .slice(0, 3);
  const today = dayOf(now);
  const money = (minor: number) => formatMoney(minor, currency.code);
  const progress = monthProgress(now);

  const switcher = (
    <View style={styles.switcher}>
      <StepButton
        icon="back"
        label="Previous month"
        disabled={!canGoBack}
        onPress={() => setOffset((o) => o - 1)}
      />
      <StepButton
        icon="forward"
        label="Next month"
        disabled={inProgress}
        onPress={() => setOffset((o) => Math.min(0, o + 1))}
      />
    </View>
  );

  return (
    <View style={styles.sheet}>
      <SheetHeader title={title} />
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        refreshControl={<Refresh onRefresh={refetch} />}>
        {breakdown.totalMinor === 0 ? (
          <>
            <View style={styles.emptyBar}>
              <Text variant="label">Your share</Text>
              {switcher}
            </View>
            <EmptyState
              art={[
                { icon: 'food', color: CATEGORY_META.food.color },
                { icon: 'tab', color: Colors.blush },
                { icon: 'bills', color: CATEGORY_META.bills.color },
              ]}
              title={`Nothing spent in ${monthName(month.from)}`}
              body="Your share of each expense, sorted by kind."
              primary={{
                label: 'Scan to pay or split',
                icon: 'scan',
                onPress: () => router.replace('/scan'),
              }}
              secondary={{
                label: 'Add an expense',
                icon: 'plus',
                onPress: () => router.replace('/expense/new'),
              }}
            />
          </>
        ) : (
          <>
            <Hero
              label="Your share"
              minor={breakdown.totalMinor}
              caption={
                <>
                  <Text variant="meta">
                    {breakdown.count} {breakdown.count === 1 ? 'expense' : 'expenses'}
                    {inProgress ? ` · day ${progress.day} of ${progress.days}` : ''}
                  </Text>
                  {switcher}
                </>
              }
            />

            <SectionLabel>By kind</SectionLabel>
            {breakdown.rows.map((row, i) => (
              <CategoryRow key={row.category} row={row} index={i} />
            ))}

            {comparison.length > 0 && (
              <>
                <SectionLabel>{`Compared with ${previousName}`}</SectionLabel>
                <View style={styles.sentences}>
                  {comparison.map((line) => (
                    <Text key={line} variant="body" color="muted">
                      {line}
                    </Text>
                  ))}
                </View>
              </>
            )}
          </>
        )}

        {inProgress && (budget === null || breakdown.totalMinor > 0) && (
          <>
            <SectionLabel>Budget</SectionLabel>
            {/* The same bar as Home, so the two read alike. */}
            <MonthBar
              rows={breakdown.rows}
              status={
                budget
                  ? budgetStatus(breakdown.totalMinor, budget, progress.day, progress.days)
                  : null
              }
              month={monthName(month.from)}
              monthEnd={monthEndLabel(month.from)}
              onSetBudget={() => router.push('/profile')}
            />
          </>
        )}

        {subscriptions.length > 0 && (
          <>
            <SectionLabel aside={money(monthlyCost(subscriptions))}>Subscriptions</SectionLabel>
            <View style={styles.sentences}>
              <Text variant="body" color="muted">
                {money(monthlyCost(subscriptions))} a month, {money(yearlyCost(subscriptions))} a
                year.
              </Text>
            </View>
            {topSubscriptions.map((sub, i) => (
              <LedgerRow
                key={sub.id}
                minor={perMonth(sub)}
                title={sub.name}
                meta={
                  <CategoryMark category={sub.category}>
                    {sub.every === 'year'
                      ? `${money(sub.amountMinor)} yearly`
                      : renewalWords(sub.nextOn, today)}
                  </CategoryMark>
                }
                note={{ text: 'a month', color: 'faint' }}
                index={i}
                onPress={() => router.push(`/subscription/${sub.id}`)}
              />
            ))}
            <View style={styles.all}>
              <ActionRow
                icon="repeat"
                title="All subscriptions"
                meta="What renews, and when"
                onPress={() => router.push('/subscriptions')}
              />
            </View>
          </>
        )}

        {breakdown.totalMinor > 0 && (
          <View style={styles.all}>
            <ActionRow
              icon="tab"
              title="See all expenses"
              meta={`Every expense in ${monthName(month.from)}, day by day`}
              onPress={() =>
                router.push({
                  pathname: '/expenses',
                  params: {
                    from: dayKey(month.from),
                    to: dayKey(new Date(month.to.getTime() - 1)),
                  },
                })
              }
            />
          </View>
        )}
      </ScrollView>
    </View>
  );
}

/** A month step: a round quiet well, faint when there's nowhere to go. */
function StepButton({
  icon,
  label,
  disabled,
  onPress,
}: {
  icon: 'back' | 'forward';
  label: string;
  disabled: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      hitSlop={4}
      style={styles.stepHit}>
      {({ pressed }) => (
        <View style={[styles.stepWell, pressed && styles.stepPressed]}>
          <Icon name={icon} size={18} color={disabled ? Colors.faint : Colors.text} />
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  sheet: { flex: 1, backgroundColor: Colors.ink },
  scroll: { flex: 1 },
  content: { flexGrow: 1, paddingBottom: Spacing.six },
  switcher: { flexDirection: 'row', gap: Spacing.one },
  emptyBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: Spacing.four,
  },
  sentences: { paddingHorizontal: Spacing.four, paddingTop: Spacing.two, gap: Spacing.one },
  all: { paddingTop: Spacing.four },
  stepHit: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  stepWell: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderCurve: 'continuous',
    backgroundColor: Colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepPressed: { transform: [{ scale: 0.97 }], backgroundColor: Colors.surfaceHigh },
});
