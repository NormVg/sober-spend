import { router, useLocalSearchParams } from 'expo-router';
import type { ReactNode } from 'react';
import { Alert, ScrollView, StyleSheet, View } from 'react-native';
import Animated from 'react-native-reanimated';

import { useDeleteExpense, useLedger } from '@/api';
import { Avatar } from '@/components/avatar';
import { Button } from '@/components/button';
import { Icon } from '@/components/icon';
import { riseIn } from '@/components/motion';
import { Numeral } from '@/components/numeral';
import { LeaderLine, Perforation, Receipt } from '@/components/receipt';
import { Refresh } from '@/components/refresh';
import { EmptyState, ErrorState, Loading, Screen } from '@/components/screen';
import { SectionLabel } from '@/components/section-label';
import { Text } from '@/components/text';
import { showToast } from '@/components/toast';
import { TopBar } from '@/components/top-bar';
import { Colors, Fonts, Spacing } from '@/constants/theme';
import { monthRange, shareOf } from '@/domain/balances';
import type { Expense, Ledger } from '@/domain/types';
import { CATEGORY_META } from '@/features/ledger/categories';
import { firstName, impactOf } from '@/features/ledger/derive';
import { ExpenseRow } from '@/features/ledger/expense-row';
import { useCurrency } from '@/features/settings/currency';
import { monthName } from '@/lib/dates';
import { formatMoney } from '@/lib/money';

/**
 * One expense, printed as a receipt: what and when at the top, a tear line, each person's
 * share on a dotted leader, the total, and the torn edge. Under the slip, one sentence on
 * what it means for you.
 */
export default function ExpenseScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data: ledger, error, isPending, refetch } = useLedger();
  const remove = useDeleteExpense();

  if (isPending)
    return (
      <Screen>
        <TopBar back />
        <Loading rows={3} />
      </Screen>
    );
  if (error)
    return (
      <Screen>
        <TopBar back />
        <ErrorState error={error} onRetry={() => void refetch()} />
      </Screen>
    );

  const expense = ledger.expenses.find((e) => e.id === id);
  if (!expense)
    return (
      <Screen>
        <TopBar back />
        <EmptyState
          title="This expense is gone"
          body="It was deleted, so it no longer counts toward anyone’s balance."
          primary={{ label: 'Back', icon: 'back', onPress: () => router.back() }}
        />
      </Screen>
    );

  const canDelete = expense.createdBy === ledger.me.id;
  const confirmDelete = () =>
    Alert.alert('Delete this expense?', 'It will be removed for everyone in it.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () =>
          remove.mutate(expense.id, {
            onSuccess: () => {
              router.back();
              showToast('Expense deleted');
            },
            onError: (e) => Alert.alert('Couldn’t delete', e.message),
          }),
      },
    ]);

  return (
    <Screen>
      <TopBar back />
      <ScrollView
        refreshControl={<Refresh onRefresh={refetch} />}
        contentContainerStyle={styles.content}>
        <Animated.View entering={riseIn(0)}>
          <ExpenseReceipt expense={expense} ledger={ledger} />
        </Animated.View>
        <Animated.View entering={riseIn(120)}>
          <Outcome expense={expense} ledger={ledger} />
          <MonthContext expense={expense} ledger={ledger} />
        </Animated.View>
        {canDelete && (
          <Animated.View entering={riseIn(180)} style={styles.delete}>
            <Button
              label="Delete expense"
              icon="trash"
              variant="dangerGhost"
              onPress={confirmDelete}
              loading={remove.isPending}
            />
          </Animated.View>
        )}
      </ScrollView>
    </Screen>
  );
}

function ExpenseReceipt({ expense, ledger }: { expense: Expense; ledger: Ledger }) {
  const me = ledger.me.id;
  const kind = CATEGORY_META[expense.category];
  const group = ledger.groups.find((g) => g.id === expense.groupId);
  const when = new Date(expense.createdAt).toLocaleDateString(undefined, {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  });
  const nameOf = (id: string) => (id === me ? 'You' : (ledger.users[id]?.name ?? 'Someone'));
  const personal = expense.splits.length === 1 && expense.splits[0].userId === expense.paidBy;
  // You first, then the others; people with a share before those with none.
  const shares = [...expense.splits].sort(
    (a, b) =>
      Number(b.userId === me) - Number(a.userId === me) ||
      Number(b.shareMinor > 0) - Number(a.shareMinor > 0),
  );
  const sharing = expense.splits.filter((x) => x.shareMinor > 0).length;
  const soleSharerId = expense.splits.find((x) => x.shareMinor > 0)?.userId ?? me;
  const soleSharer = soleSharerId === me ? 'you' : firstName(ledger.users[soleSharerId], me);

  return (
    <Receipt>
      <View style={styles.kind}>
        <Icon name={kind.icon} size={16} color={kind.color} />
        <Text variant="label" style={{ color: kind.color }}>
          {kind.label}
        </Text>
        <Text variant="label" color="faint">
          ·
        </Text>
        <Text variant="label">{group ? group.name : when}</Text>
      </View>
      <Text style={styles.what} numberOfLines={3}>
        {expense.description}
      </Text>
      {group && <Text variant="meta">{when}</Text>}

      {!personal && <Perforation />}

      {!personal && (
        <View style={styles.lines}>
          <Text variant="label">Paid by</Text>
          <PersonLine
            name={nameOf(expense.paidBy)}
            image={ledger.users[expense.paidBy]?.image}
            right={<Numeral minor={expense.amountMinor} size="small" />}
          />

          <Text variant="label" style={styles.section}>
            Shares
          </Text>
          {shares.map((s) => (
            <PersonLine
              key={s.userId}
              name={nameOf(s.userId)}
              image={ledger.users[s.userId]?.image}
              right={
                s.shareMinor === 0 ? (
                  <Text variant="meta">nothing</Text>
                ) : (
                  <Numeral minor={s.shareMinor} size="small" />
                )
              }
            />
          ))}
        </View>
      )}

      <Perforation />

      <View style={styles.total}>
        <View>
          <Text variant="label">Total</Text>
          <Text variant="meta">
            {personal
              ? 'just you'
              : sharing === 1
                ? `all on ${soleSharer}`
                : `split between ${sharing}`}
          </Text>
        </View>
        <Numeral minor={expense.amountMinor} size="large" color="blush" symbol animate />
      </View>
    </Receipt>
  );
}

/** A person on the receipt: avatar and name, dotted leader, their amount. */
function PersonLine({
  name,
  image,
  right,
}: {
  name: string;
  image?: string | null;
  right: ReactNode;
}) {
  return (
    <LeaderLine
      left={
        <View style={styles.who}>
          <Avatar name={name} image={image} size={26} />
          <Text variant="bodyStrong">{name}</Text>
        </View>
      }
      right={right}
    />
  );
}

/** One plain sentence: what this expense did to your balance. */
function Outcome({ expense, ledger }: { expense: Expense; ledger: Ledger }) {
  const currency = useCurrency();
  const me = ledger.me.id;
  const impact = impactOf(expense, me);
  const money = (minor: number) => formatMoney(minor, currency.code);
  const others = expense.splits.filter((s) => s.userId !== expense.paidBy);
  const names = others.map((s) => firstName(ledger.users[s.userId], me));
  const list =
    names.length <= 2
      ? names.join(' and ')
      : `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`;

  let sentence: { lead: string; amount?: string; tail?: string; color?: 'owed' | 'owe' };
  if (impact.kind === 'lent')
    sentence = {
      lead: `${list} ${names.length === 1 ? 'owes' : 'owe'} you `,
      amount: money(impact.amountMinor),
      tail: ' for this.',
      color: 'owed',
    };
  else if (impact.kind === 'borrowed')
    sentence = {
      lead: `You owe ${firstName(ledger.users[expense.paidBy], me)} `,
      amount: money(impact.amountMinor),
      tail: ' for this.',
      color: 'owe',
    };
  else if (impact.kind === 'personal') return null;
  else sentence = { lead: 'You weren’t part of this one.' };

  return (
    <View style={styles.outcome}>
      <Text style={styles.sentence}>
        {sentence.lead}
        {sentence.amount && (
          <Text style={[styles.sentence, { color: Colors[sentence.color ?? 'text'] }]}>
            {sentence.amount}
          </Text>
        )}
        {sentence.tail}
      </Text>
    </View>
  );
}

/**
 * Tracking context: this kind of spending across the month, with the other entries, so one
 * receipt answers "how much have I spent on food lately?".
 */
function MonthContext({ expense, ledger }: { expense: Expense; ledger: Ledger }) {
  const currency = useCurrency();
  const me = ledger.me.id;
  if (shareOf(expense, me) === 0) return null;
  const when = new Date(expense.createdAt);
  const range = monthRange(when);
  const kind = CATEGORY_META[expense.category];
  const same = ledger.expenses.filter((e) => {
    const t = new Date(e.createdAt);
    return e.category === expense.category && t >= range.from && t < range.to && shareOf(e, me) > 0;
  });
  const total = same.reduce((sum, e) => sum + shareOf(e, me), 0);
  const others = same.filter((e) => e.id !== expense.id).slice(0, 6);

  return (
    <View style={styles.context}>
      <SectionLabel aside={`yours ${formatMoney(total, currency.code)}`}>
        {`${kind.label} in ${monthName(when)}`}
      </SectionLabel>
      {others.length === 0 ? (
        <Text variant="meta" style={styles.contextEmpty}>
          The only {kind.label.toLowerCase()} expense this month.
        </Text>
      ) : (
        others.map((e, i) => (
          <ExpenseRow key={e.id} expense={e} ledger={ledger} showDate index={i} />
        ))
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingHorizontal: Spacing.three,
    paddingTop: Spacing.two,
    paddingBottom: Spacing.six,
  },
  kind: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: Spacing.two },
  what: {
    fontFamily: Fonts.heavy,
    fontSize: 34,
    lineHeight: 38,
    letterSpacing: -1.1,
    color: Colors.text,
    marginBottom: Spacing.one,
  },
  lines: { gap: Spacing.three },
  who: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  section: { marginTop: Spacing.two },
  total: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: Spacing.three,
  },
  context: { marginHorizontal: -Spacing.three, paddingTop: Spacing.two },
  contextEmpty: { paddingHorizontal: Spacing.four, paddingTop: Spacing.two },
  delete: { marginTop: Spacing.four },
  outcome: {
    paddingHorizontal: Spacing.two,
    paddingTop: Spacing.four,
    paddingBottom: 0,
  },
  sentence: {
    fontFamily: Fonts.semibold,
    fontSize: 18,
    lineHeight: 25,
    letterSpacing: -0.3,
    color: Colors.text,
  },
});
