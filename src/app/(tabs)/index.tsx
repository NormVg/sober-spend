import { useEffect } from 'react';
import { router } from 'expo-router';
import { Pressable, SectionList, StyleSheet, View } from 'react-native';

import { useLedger, useNotifications } from '@/api';
import { BalancePill } from '@/components/balance-pill';
import { IconButton } from '@/components/button';
import { Hero } from '@/components/hero';
import { ActionRow } from '@/components/action-row';
import { Icon } from '@/components/icon';
import { MonthBar } from '@/components/month-bar';
import { usePullLogo } from '@/components/refresh';
import { needsSetup } from '@/features/onboarding/needs-setup';
import { useOnboardingStore } from '@/stores/onboarding';
import { EmptyState, ErrorState, Loading, Screen } from '@/components/screen';
import { SectionLabel } from '@/components/section-label';
import { Text } from '@/components/text';
import { TopBar } from '@/components/top-bar';
import { Watermark } from '@/components/watermark';
import { Colors, Spacing } from '@/constants/theme';
import { monthRange, shareOf, spentBy } from '@/domain/balances';
import { queryExpenses } from '@/domain/expense-query';
import { budgetStatus, spendingByCategory } from '@/domain/insights';
import { monthEndLabel } from '@/features/budget/words';
import { CATEGORY_META } from '@/features/ledger/categories';
import { peopleBalances, totals } from '@/features/ledger/derive';
import { ExpenseRow } from '@/features/ledger/expense-row';
import { useCurrency } from '@/features/settings/currency';
import { groupByDay, monthName, monthProgress } from '@/lib/dates';
import { formatMoney } from '@/lib/money';

/** Home shows this month's latest expenses, up to this many; the rest are in All expenses. */
const HOME_ROWS = 30;

/**
 * Home: the running tab. Your share of this month's spending is the one loud number, then
 * the month in one bar, then this month's expenses day by day (the latest few dozen; the
 * full history is one tap away), each tagged by kind and saying what it means for you.
 */
export default function HomeScreen() {
  const currency = useCurrency();
  const { data: ledger, error, isPending, refetch } = useLedger();
  const pull = usePullLogo(refetch);
  // A brand-new account opens first-time setup once; anyone with history never sees it.
  const setupDone = useOnboardingStore((st) => st.setupDone);
  useEffect(() => {
    if (!ledger || setupDone) return;
    if (needsSetup(ledger)) router.push('/setup');
    else useOnboardingStore.setState({ setupDone: true });
  }, [ledger, setupDone]);
  const { data: notifications } = useNotifications();

  const bar = (
    <TopBar
      wordmark
      right={
        <>
          <Bell unread={notifications?.unread ?? 0} />
          <IconButton
            icon="plus"
            label="Add an expense"
            onPress={() => router.push('/expense/new')}
          />
        </>
      }
    />
  );

  if (isPending)
    return (
      <Screen>
        {bar}
        <Loading />
      </Screen>
    );
  if (error)
    return (
      <Screen>
        {bar}
        <ErrorState error={error} onRetry={() => void refetch()} />
      </Screen>
    );

  const me = ledger.me.id;
  const month = monthRange();
  const spent = spentBy(me, ledger.expenses, month);
  const progress = monthProgress();
  const budget = ledger.me.monthlyBudgetMinor ?? null;
  const byKind = spendingByCategory(me, ledger.expenses, month);
  const { net } = totals(peopleBalances(ledger));
  // Never the whole ledger: this month's latest rows, and a way to the rest.
  const recent = queryExpenses(
    me,
    ledger.expenses,
    { range: { from: month.from, to: null } },
    HOME_ROWS,
  );
  const sections = groupByDay(recent.items, (e) => e.createdAt);
  const any = ledger.expenses.length > 0;
  const more = ledger.expenses.length > recent.items.length;
  let row = 0;

  return (
    <Screen>
      {bar}
      <View style={styles.list}>
        {pull.logo}
        <SectionList
          style={{ flex: 1 }}
          sections={sections}
          keyExtractor={(e) => e.id}
          stickySectionHeadersEnabled={false}
          {...pull.scroll}
          contentContainerStyle={{ flexGrow: 1 }}
          ListFooterComponent={
            <>
              {any ? (
                <ActionRow
                  icon="tab"
                  title={more ? `See all ${ledger.expenses.length} expenses` : 'See all expenses'}
                  meta="Search, and filter by date, kind or person"
                  onPress={() => router.push('/expenses')}
                />
              ) : null}
              <Watermark />
            </>
          }
          ListFooterComponentStyle={{ flex: 1, justifyContent: 'flex-end' }}
          ListHeaderComponent={
            any ? (
              <View>
                <Hero
                  label={`${monthName()} so far`}
                  minor={spent}
                  caption={
                    <>
                      <Text variant="meta">
                        Day {progress.day} of {progress.days}
                      </Text>
                      <BalancePill net={net} href="/people" />
                    </>
                  }
                />
                <MonthBar
                  rows={byKind.rows}
                  status={budget ? budgetStatus(spent, budget, progress.day, progress.days) : null}
                  month={monthName()}
                  monthEnd={monthEndLabel()}
                  onPress={() => router.push('/insights')}
                  onSetBudget={() => router.push('/profile')}
                />
              </View>
            ) : undefined
          }
          renderSectionHeader={({ section }) => (
            <SectionLabel
              aside={`yours ${formatMoney(
                section.data.reduce((sum, e) => sum + shareOf(e, me), 0),
                currency.code,
              )}`}>
              {section.title}
            </SectionLabel>
          )}
          renderItem={({ item }) => <ExpenseRow expense={item} ledger={ledger} index={row++} />}
          ListEmptyComponent={
            any ? (
              <Text variant="meta" style={styles.none}>
                Nothing added in {monthName()} yet.
              </Text>
            ) : (
              <EmptyState
                art={[
                  { icon: 'food', color: CATEGORY_META.food.color },
                  { icon: 'tab', color: '#FFD3DE' },
                  { icon: 'travel', color: CATEGORY_META.travel.color },
                ]}
                title="Your tab is empty"
                body="Scan a QR to pay and record it, or add an expense yourself. Your month adds up here."
                primary={{
                  label: 'Scan to pay or split',
                  icon: 'scan',
                  onPress: () => router.push('/scan'),
                }}
                secondary={{
                  label: 'Add an expense',
                  icon: 'plus',
                  onPress: () => router.push('/expense/new'),
                }}
              />
            )
          }
        />
      </View>
    </Screen>
  );
}

/** The bell: a quiet way in, with a dot while something hasn't been seen. */
function Bell({ unread }: { unread: number }) {
  return (
    <Pressable
      onPress={() => router.push('/notifications')}
      accessibilityRole="button"
      accessibilityLabel={unread ? `${unread} new notifications` : 'Notifications'}
      hitSlop={4}
      style={styles.bellHit}>
      <View style={styles.bellWell}>
        <Icon name="bell" size={20} color={Colors.text} />
        {unread > 0 && <View style={styles.bellDot} />}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  none: { paddingHorizontal: Spacing.four, paddingVertical: Spacing.four },
  bellHit: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  bellWell: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderCurve: 'continuous',
    backgroundColor: Colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bellDot: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 8,
    height: 8,
    borderRadius: 4,
    borderCurve: 'continuous',
    backgroundColor: Colors.blush,
  },
  list: { flex: 1 },
});
