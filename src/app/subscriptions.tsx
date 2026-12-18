import { router } from 'expo-router';
import { FlatList, StyleSheet, View } from 'react-native';

import { useLedger, useRecordSubscription, useSkipSubscription } from '@/api';
import { Button, IconButton } from '@/components/button';
import { CategoryMark } from '@/components/category-mark';
import { showError } from '@/components/dialog';
import { Hero } from '@/components/hero';
import { LedgerRow } from '@/components/ledger-row';
import { Refresh } from '@/components/refresh';
import { EmptyState, ErrorState, Loading, Screen } from '@/components/screen';
import { SectionLabel } from '@/components/section-label';
import { Text } from '@/components/text';
import { showToast } from '@/components/toast';
import { TopBar } from '@/components/top-bar';
import { Watermark } from '@/components/watermark';
import { Colors, Radius, Spacing } from '@/constants/theme';
import {
  dayOf,
  dueToConfirm,
  everyWord,
  monthlyCost,
  renewalWords,
  yearlyCost,
} from '@/domain/subscriptions';
import type { Ledger, Subscription } from '@/domain/types';
import { CATEGORY_META } from '@/features/ledger/categories';
import { useCurrency } from '@/features/settings/currency';
import { formatMoney } from '@/lib/money';

/**
 * What renews, and when: the cost a month and a year, the "Ask me first" renewals waiting on
 * you (Add it or Skip), then every subscription by its next renewal. Only you see these.
 */
export default function SubscriptionsScreen() {
  const { data: ledger, error, isPending, refetch } = useLedger();
  const currency = useCurrency();
  const money = (minor: number) => formatMoney(minor, currency.code);
  const bar = (
    <TopBar
      back
      right={
        <IconButton
          icon="plus"
          label="Add a subscription"
          onPress={() => router.push('/subscription/new')}
        />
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

  const today = dayOf(new Date());
  const subs = [...(ledger.subscriptions ?? [])].sort(
    (a, b) =>
      Number(a.paused) - Number(b.paused) ||
      a.nextOn.localeCompare(b.nextOn) ||
      a.name.localeCompare(b.name),
  );
  const due = dueToConfirm(subs, today);
  const group = (s: Subscription) =>
    s.groupId ? (ledger.groups.find((g) => g.id === s.groupId)?.name ?? null) : null;

  return (
    <Screen>
      {bar}
      <FlatList
        style={{ flex: 1 }}
        data={subs}
        keyExtractor={(s) => s.id}
        refreshControl={<Refresh onRefresh={refetch} />}
        contentContainerStyle={{ flexGrow: 1 }}
        ListHeaderComponent={
          subs.length > 0 ? (
            <>
              <View style={styles.heading}>
                <Text variant="title">Subscriptions</Text>
              </View>
              <Hero
                label="A month"
                minor={monthlyCost(subs)}
                caption={<Text variant="meta">{money(yearlyCost(subs))} a year</Text>}
              />
              {due.length > 0 ? (
                <>
                  <SectionLabel aside={`${due.length}`}>Due</SectionLabel>
                  {due.map((s) => (
                    <DueRow key={s.id} sub={s} ledger={ledger} today={today} />
                  ))}
                </>
              ) : null}
              <SectionLabel aside={`${subs.length}`}>All</SectionLabel>
            </>
          ) : undefined
        }
        renderItem={({ item, index }) => (
          <LedgerRow
            minor={item.amountMinor}
            title={item.name}
            meta={
              <CategoryMark category={item.category}>
                {[
                  everyWord(item.every),
                  item.paused ? null : renewalWords(item.nextOn, today),
                  group(item),
                ]
                  .filter(Boolean)
                  .join(' · ')}
              </CategoryMark>
            }
            note={
              item.paused
                ? { text: 'Paused', color: 'faint' }
                : item.auto
                  ? undefined
                  : { text: 'asks first', color: 'faint' }
            }
            index={index}
            onPress={() => router.push(`/subscription/${item.id}`)}
          />
        )}
        ListFooterComponent={<Watermark />}
        ListFooterComponentStyle={{ flex: 1, justifyContent: 'flex-end' }}
        ListEmptyComponent={
          <EmptyState
            art={[
              { icon: 'fun', color: CATEGORY_META.fun.color },
              { icon: 'repeat', color: Colors.blush },
              { icon: 'bills', color: CATEGORY_META.bills.color },
            ]}
            title="No subscriptions yet"
            body="Netflix, the gym, your phone plan: what renews, and when."
            primary={{
              label: 'Add a subscription',
              icon: 'plus',
              onPress: () => router.push('/subscription/new'),
            }}
            secondary={{ label: 'Back', onPress: () => router.back() }}
          />
        }
      />
    </Screen>
  );
}

/** An "Ask me first" renewal that came: add it to the tab, or skip this one. */
function DueRow({ sub, ledger, today }: { sub: Subscription; ledger: Ledger; today: string }) {
  const currency = useCurrency();
  const record = useRecordSubscription();
  const skip = useSkipSubscription();
  const money = formatMoney(sub.amountMinor, currency.code);
  const busy = record.isPending || skip.isPending;
  const where = sub.groupId ? ledger.groups.find((g) => g.id === sub.groupId)?.name : null;

  return (
    <View style={styles.due}>
      <View style={styles.dueWords}>
        <Text variant="bodyStrong" numberOfLines={1}>
          {sub.name} {renewalWords(sub.nextOn, today)} · {money}
        </Text>
        <Text variant="meta" numberOfLines={1}>
          {where ? `Split in ${where}` : 'Just you'}
        </Text>
      </View>
      <View style={styles.dueActions}>
        <Button
          label="Skip"
          variant="ghost"
          disabled={busy}
          onPress={() =>
            skip.mutate(sub.id, {
              onSuccess: () => showToast(`Skipped ${sub.name}`),
              onError: (e) => showError('Couldn’t skip it', e.message),
            })
          }
          style={styles.dueButton}
        />
        <Button
          label="Add it"
          variant="secondary"
          icon="plus"
          loading={record.isPending}
          disabled={busy}
          onPress={() =>
            record.mutate(sub.id, {
              onSuccess: () => showToast(`Added ${sub.name} · ${money}`),
              onError: (e) => showError('Couldn’t add it', e.message),
            })
          }
          style={styles.dueButton}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  heading: { paddingHorizontal: Spacing.four, paddingBottom: Spacing.two },
  due: {
    marginHorizontal: Spacing.four,
    marginBottom: Spacing.two,
    padding: Spacing.three,
    gap: Spacing.two,
    borderRadius: Radius.md,
    borderCurve: 'continuous',
    backgroundColor: Colors.surface,
  },
  dueWords: { gap: 2 },
  dueActions: { flexDirection: 'row', justifyContent: 'flex-end', gap: Spacing.two },
  dueButton: { paddingHorizontal: Spacing.three },
});
