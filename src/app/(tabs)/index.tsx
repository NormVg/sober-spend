import { router } from 'expo-router';
import { Pressable, SectionList, StyleSheet, View } from 'react-native';

import { useLedger, useNotifications } from '@/api';
import { BalancePill } from '@/components/balance-pill';
import { BudgetMeter, SetBudgetRow } from '@/components/budget-meter';
import { IconButton } from '@/components/button';
import { CategoryStrip } from '@/components/category-bars';
import { Hero } from '@/components/hero';
import { Icon } from '@/components/icon';
import { Refresh } from '@/components/refresh';
import { EmptyState, ErrorState, Loading, Screen } from '@/components/screen';
import { SectionLabel } from '@/components/section-label';
import { Text } from '@/components/text';
import { TopBar } from '@/components/top-bar';
import { Watermark } from '@/components/watermark';
import { Colors } from '@/constants/theme';
import { monthRange, shareOf, spentBy } from '@/domain/balances';
import { budgetStatus, spendingByCategory } from '@/domain/insights';
import { CATEGORY_META } from '@/features/ledger/categories';
import { peopleBalances, totals } from '@/features/ledger/derive';
import { ExpenseRow } from '@/features/ledger/expense-row';
import { useCurrency } from '@/features/settings/currency';
import { groupByDay, monthName, monthProgress } from '@/lib/dates';
import { formatMoney } from '@/lib/money';

/**
 * Home: the running tab. Your share of this month's spending is the one loud number;
 * below it every expense, day by day, each tagged by kind and saying what it means for you.
 */
export default function HomeScreen() {
  const currency = useCurrency();
  const { data: ledger, error, isPending, refetch } = useLedger();
  const { data: notifications } = useNotifications();

  const bar = (
    <TopBar
      wordmark
      right={
        <>
          <Bell unread={notifications?.unread ?? 0} />
          <IconButton icon="scan" label="Scan a code" onPress={() => router.push('/scan')} />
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
  const openInsights = () => router.push('/insights');
  const { net } = totals(peopleBalances(ledger));
  const sections = groupByDay(ledger.expenses, (e) => e.createdAt);
  let row = 0;

  return (
    <Screen>
      {bar}
      <SectionList
        style={{ flex: 1 }}
        sections={sections}
        keyExtractor={(e) => e.id}
        stickySectionHeadersEnabled={false}
        refreshControl={<Refresh onRefresh={refetch} />}
        contentContainerStyle={{ flexGrow: 1 }}
        ListFooterComponent={<Watermark />}
        ListFooterComponentStyle={{ flex: 1, justifyContent: 'flex-end' }}
        ListHeaderComponent={
          sections.length > 0 ? (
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
              {budget ? (
                <BudgetMeter
                  status={budgetStatus(spent, budget, progress.day, progress.days)}
                  month={monthName()}
                  onPress={openInsights}
                />
              ) : (
                <SetBudgetRow onPress={() => router.push('/profile')} />
              )}
              {byKind.totalMinor > 0 && <CategoryStrip rows={byKind.rows} onPress={openInsights} />}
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
          <EmptyState
            art={[
              { icon: 'food', color: CATEGORY_META.food.color },
              { icon: 'tab', color: '#FFD3DE' },
              { icon: 'travel', color: CATEGORY_META.travel.color },
            ]}
            title="Your tab is empty"
            body="Add what you spend, alone or split with friends. Your share of the month adds up here."
            primary={{
              label: 'Add your first expense',
              icon: 'plus',
              onPress: () => router.push('/expense/new'),
            }}
            secondary={{
              label: 'Scan a friend’s code',
              icon: 'scan',
              onPress: () => router.push('/scan'),
            }}
          />
        }
      />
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
});
