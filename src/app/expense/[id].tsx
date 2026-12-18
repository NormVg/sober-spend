import { router, useLocalSearchParams } from 'expo-router';
import { ScrollView, StyleSheet, View } from 'react-native';
import Animated from 'react-native-reanimated';

import { confirmAction, showError } from '@/components/dialog';
import { useDeleteExpense, useExpenseToPayment, useLedger } from '@/api';
import { Avatar } from '@/components/avatar';
import { Button } from '@/components/button';
import { Icon } from '@/components/icon';
import { riseIn } from '@/components/motion';
import { Numeral } from '@/components/numeral';
import { Perforation, Receipt } from '@/components/receipt';
import { Refresh } from '@/components/refresh';
import { EmptyState, ErrorState, Loading, Screen } from '@/components/screen';
import { SectionLabel } from '@/components/section-label';
import { Text } from '@/components/text';
import { showToast } from '@/components/toast';
import { TopBar } from '@/components/top-bar';
import { Watermark } from '@/components/watermark';
import { Colors, Fonts, Spacing } from '@/constants/theme';
import { monthRange, shareOf } from '@/domain/balances';
import type { Expense, Ledger } from '@/domain/types';
import { CATEGORY_META } from '@/features/ledger/categories';
import { firstName, impactOf, moneyGivenShape } from '@/features/ledger/derive';
import { ExpenseRow } from '@/features/ledger/expense-row';
import { useCurrency } from '@/features/settings/currency';
import { monthName } from '@/lib/dates';
import { formatMoney } from '@/lib/money';
import { goBack } from '@/lib/navigation';

/**
 * One expense, printed as a receipt: what and when at the top, a tear line, each person's
 * share on a dotted leader, the total, and the torn edge. Under the slip, one sentence on
 * what it means for you.
 */
export default function ExpenseScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data: ledger, error, isPending, refetch } = useLedger();
  const remove = useDeleteExpense();
  const toPayment = useExpenseToPayment();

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
          scene="torn"
          title="This expense was deleted"
          body="It no longer counts toward anyone’s balance."
          primary={{ label: 'Back', icon: 'back', onPress: () => goBack() }}
        />
      </Screen>
    );

  const canDelete = expense.createdBy === ledger.me.id;
  const confirmDelete = () =>
    confirmAction({
      title: 'Delete this expense?',
      message: 'It’s removed for everyone in it, and balances update. This can’t be undone.',
      confirmLabel: 'Delete expense',
      destructive: true,
      onConfirm: () =>
        remove.mutate(expense.id, {
          onSuccess: () => {
            goBack();
            showToast('Expense deleted');
          },
          onError: (e) => showError('Couldn’t delete the expense', e.message),
        }),
    });

  // A loan or a repayment written down as an expense: offer to make it what it was.
  const shape = moneyGivenShape(expense, ledger.me.id);
  const confirmToPayment = () =>
    confirmAction({
      title: shape === 'gave' ? 'Make it money you gave?' : 'Make it money you got?',
      message: 'It moves out of your spending and stays in what’s owed between you.',
      confirmLabel: shape === 'gave' ? 'Make it money you gave' : 'Make it money you got',
      onConfirm: () =>
        toPayment.mutate(expense.id, {
          onSuccess: () => {
            goBack();
            showToast(shape === 'gave' ? 'Moved to money you gave' : 'Moved to money you got');
          },
          onError: (e) => showError('Couldn’t change it', e.message),
        }),
    });

  return (
    <Screen>
      <TopBar back />
      <ScrollView
        refreshControl={<Refresh onRefresh={refetch} />}
        contentContainerStyle={styles.content}>
        <View>
          <Animated.View entering={riseIn(0)}>
            <ExpenseSummary expense={expense} ledger={ledger} />
          </Animated.View>
          {canDelete && (
            <Animated.View entering={riseIn(120)} style={styles.actions}>
              <Button
                label="Edit expense"
                icon="edit"
                variant="secondary"
                onPress={() =>
                  router.push({ pathname: '/expense/new', params: { expenseId: expense.id } })
                }
              />
            </Animated.View>
          )}
          <Animated.View entering={riseIn(180)}>
            <MonthContext expense={expense} ledger={ledger} />
          </Animated.View>
          {shape ? (
            <View style={styles.quiet}>
              <Button
                label={shape === 'gave' ? 'Make it money you gave' : 'Make it money you got'}
                icon="settle"
                variant="ghost"
                onPress={confirmToPayment}
                loading={toPayment.isPending}
              />
            </View>
          ) : null}
          {/* Destructive last, on its own, as on a person's or a group's page. */}
          {canDelete && (
            <View style={styles.danger}>
              <Button
                label="Delete expense"
                icon="trash"
                variant="dangerGhost"
                onPress={confirmDelete}
                loading={remove.isPending}
              />
            </View>
          )}
        </View>
        <Watermark />
      </ScrollView>
    </Screen>
  );
}

/** What it was, the amount, and each person's share, with a tag on whoever paid. */
function ExpenseSummary({ expense, ledger }: { expense: Expense; ledger: Ledger }) {
  const currency = useCurrency();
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
  // Whoever paid first, then you, then everyone else.
  const rank = (id: string) => (id === expense.paidBy ? 0 : id === me ? 1 : 2);
  const people = [...expense.splits].sort((a, b) => rank(a.userId) - rank(b.userId));
  // Who put it in, when it wasn't you.
  const adder = expense.createdBy === me ? null : firstName(ledger.users[expense.createdBy], me);

  return (
    <View>
      <Receipt>
        <View style={styles.kind}>
          <Icon name={kind.icon} size={15} color={kind.color} />
          <Text variant="meta" style={{ color: kind.color }}>
            {kind.label}
          </Text>
          <Text variant="meta">
            · {group ? `${group.name} · ` : ''}
            {when}
          </Text>
        </View>
        <Text style={styles.what} numberOfLines={3}>
          {expense.description}
        </Text>

        {!personal && (
          <>
            <Perforation />
            {people.map((s) => (
              <View key={s.userId} style={styles.person}>
                <Avatar name={nameOf(s.userId)} image={ledger.users[s.userId]?.image} size={32} />
                <View style={styles.personName}>
                  <Text variant="bodyStrong" numberOfLines={1}>
                    {nameOf(s.userId)}
                  </Text>
                  {s.userId === expense.paidBy ? (
                    <Text variant="meta">
                      paid {formatMoney(expense.amountMinor, currency.code)}
                    </Text>
                  ) : null}
                </View>
                {s.shareMinor === 0 ? (
                  <Text variant="meta">no share</Text>
                ) : (
                  <Numeral minor={s.shareMinor} size="small" />
                )}
              </View>
            ))}
          </>
        )}

        <Perforation />
        <View style={styles.total}>
          <View style={styles.totalWords}>
            <Text variant="label">Total</Text>
            {adder ? (
              <Text variant="meta" color="faint">
                {adder} added this
              </Text>
            ) : null}
          </View>
          <Numeral minor={expense.amountMinor} size="large" color="blush" symbol animate />
        </View>
      </Receipt>

      <Outcome expense={expense} ledger={ledger} />
    </View>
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
  else sentence = { lead: 'You’re not in this expense.' };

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
  quiet: { paddingTop: Spacing.three },
  content: {
    paddingHorizontal: Spacing.three,
    paddingTop: Spacing.two,
    flexGrow: 1,
    justifyContent: 'space-between',
  },
  kind: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: Spacing.two },
  what: {
    fontFamily: Fonts.heavy,
    fontSize: 30,
    lineHeight: 36,
    letterSpacing: -1,
    color: Colors.text,
  },
  person: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    paddingVertical: Spacing.two,
  },
  personName: { flex: 1, gap: 2 },
  total: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: Spacing.three,
  },
  totalWords: { gap: 2, paddingBottom: 8 },
  context: { marginHorizontal: -Spacing.three, paddingTop: Spacing.two },
  contextEmpty: { paddingHorizontal: Spacing.four, paddingTop: Spacing.two },
  actions: { marginTop: Spacing.four },
  danger: { paddingTop: Spacing.five },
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
