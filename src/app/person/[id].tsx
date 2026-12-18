import * as Clipboard from 'expo-clipboard';
import { router, useLocalSearchParams } from 'expo-router';
import { FlatList, StyleSheet, View } from 'react-native';

import { confirmAction, showDialog, showError } from '@/components/dialog';
import { useLedger, useRemoveFriend } from '@/api';
import { ActionRow } from '@/components/action-row';
import { Avatar, personColor } from '@/components/avatar';
import { Button, IconButton } from '@/components/button';
import { Hero } from '@/components/hero';
import { Icon } from '@/components/icon';
import { PressableScale } from '@/components/motion';
import { LedgerRow } from '@/components/ledger-row';
import { EmptyState, ErrorState, Loading, Screen } from '@/components/screen';
import { SectionLabel } from '@/components/section-label';
import { Refresh } from '@/components/refresh';
import { showToast } from '@/components/toast';
import { Text } from '@/components/text';
import { TopBar } from '@/components/top-bar';
import { Watermark } from '@/components/watermark';
import { Colors, Spacing } from '@/constants/theme';
import { balanceWords } from '@/features/ledger/balance-words';
import { peopleBalances, sharedExpenses } from '@/features/ledger/derive';
import { CATEGORY_META } from '@/features/ledger/categories';
import { ExpenseRow } from '@/features/ledger/expense-row';
import { PaymentRow } from '@/features/ledger/payment-row';
import { goBack } from '@/lib/navigation';

/** Everything between you and one person: each group, plus expenses outside groups. */
export default function PersonScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data: ledger, error, isPending, refetch } = useLedger();
  const remove = useRemoveFriend();
  const bar = (
    <TopBar
      back
      right={
        <IconButton
          icon="plus"
          label="Add expense with this person"
          onPress={() => router.push({ pathname: '/expense/new', params: { friendId: id } })}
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

  const person = peopleBalances(ledger).find((p) => p.user.id === id);
  if (!person)
    return (
      <Screen>
        {bar}
        <EmptyState
          art={[
            { icon: 'person', color: Colors.faint },
            { icon: 'person', color: Colors.muted },
            { icon: 'person', color: Colors.faint },
          ]}
          title="Not connected"
          body="You’re not connected with this person anymore. Scan their code to connect again."
          primary={{ label: 'Scan their code', icon: 'scan', onPress: () => router.push('/scan') }}
          secondary={{ label: 'Back to people', onPress: () => goBack('/people') }}
        />
      </Screen>
    );

  const { user, balanceMinor, byGroup } = person;
  const words = balanceWords(balanceMinor);
  const headline =
    balanceMinor > 0
      ? `${user.name} owes you`
      : balanceMinor < 0
        ? `You owe ${user.name}`
        : 'Settled up';
  const breakdown = [...byGroup.entries()].filter(([, v]) => v !== 0);
  const expenses = sharedExpenses(ledger, user.id);
  // Money given between you two (paid back, lent) sits in the same history, by date.
  const payments = ledger.settlements.filter(
    (s) =>
      (s.fromId === user.id && s.toId === ledger.me.id) ||
      (s.fromId === ledger.me.id && s.toId === user.id),
  );
  const items = [
    ...expenses.map((expense) => ({ kind: 'expense' as const, expense, at: expense.createdAt })),
    ...payments.map((payment) => ({ kind: 'payment' as const, payment, at: payment.createdAt })),
  ].sort((a, b) => b.at.localeCompare(a.at));
  const first = user.name.split(' ')[0] ?? user.name;
  const isDirectFriend = (ledger.directFriendIds ?? []).includes(user.id);
  const sharedGroups = ledger.groups.filter((g) => g.memberIds.includes(user.id));

  const confirmRemove = () => {
    // Connected only through groups: there's no friendship to remove, so say where it comes from.
    if (!isDirectFriend) {
      const names = sharedGroups.map((g) => g.name).join(', ');
      const only = sharedGroups[0];
      showDialog({
        title: `${first} is in your groups`,
        message: `You’re connected through ${names}, not as friends, so there’s nothing to remove. To stop splitting with ${first}, leave ${sharedGroups.length === 1 ? 'that group' : 'those groups'}.`,
        actions:
          only && sharedGroups.length === 1
            ? [
                {
                  label: `Open ${only.name}`,
                  kind: 'primary',
                  onPress: () => router.push(`/group/${only.id}`),
                },
                { label: 'Not now', kind: 'cancel' },
              ]
            : [{ label: 'OK', kind: 'cancel' }],
      });
      return;
    }
    if (balanceMinor !== 0) {
      showDialog({
        title: `Settle up with ${first} first`,
        message: `You can remove ${first} once you’re settled up.`,
        actions: [
          {
            label: 'Settle up',
            kind: 'primary',
            onPress: () => router.push({ pathname: '/settle', params: { friendId: user.id } }),
          },
          { label: 'Not now', kind: 'cancel' },
        ],
      });
      return;
    }
    const stays =
      sharedGroups.length > 0
        ? ` You’ll still share ${sharedGroups.map((g) => g.name).join(', ')}.`
        : '';
    confirmAction({
      title: `Remove ${first}?`,
      message: `You won’t be able to split with ${first} outside groups. Past expenses stay in your history.${stays}`,
      confirmLabel: 'Remove friend',
      destructive: true,
      onConfirm: () =>
        remove.mutate(user.id, {
          onSuccess: () => {
            if (sharedGroups.length === 0) goBack('/people');
            showToast(`Removed ${user.name}`);
          },
          onError: (e) => showError(`Couldn’t remove ${first}`, e.message),
        }),
    });
  };

  return (
    <Screen>
      {bar}
      <FlatList
        style={{ flex: 1 }}
        data={items}
        keyExtractor={(item) => (item.kind === 'expense' ? item.expense.id : item.payment.id)}
        refreshControl={<Refresh onRefresh={refetch} />}
        contentContainerStyle={{ flexGrow: 1 }}
        ListHeaderComponent={
          <>
            <View style={styles.identity}>
              <Avatar name={user.name} image={user.image} size={52} />
              <Text variant="title" numberOfLines={1} style={styles.name}>
                {user.name}
              </Text>
            </View>
            {user.upiId ? (
              <PressableScale
                scaleTo={0.98}
                onPress={async () => {
                  await Clipboard.setStringAsync(user.upiId ?? '');
                  showToast('UPI ID copied');
                }}
                accessibilityRole="button"
                accessibilityLabel={`Copy UPI ID ${user.upiId}`}
                style={styles.upi}>
                <Text variant="meta" color="muted" numberOfLines={1} style={styles.upiText}>
                  UPI · {user.upiId}
                </Text>
                <Icon name="copy" size={14} color={Colors.faint} />
              </PressableScale>
            ) : null}
            <Hero
              label={headline}
              minor={Math.abs(balanceMinor)}
              color={balanceMinor === 0 ? 'settled' : words.color}
            />
            <View style={styles.actions}>
              {balanceMinor !== 0 && (
                <Button
                  label="Settle up"
                  icon="settle"
                  style={styles.action}
                  onPress={() =>
                    router.push({ pathname: '/settle', params: { friendId: user.id } })
                  }
                />
              )}
              <Button
                label="Add expense"
                icon="plus"
                variant={balanceMinor === 0 ? 'primary' : 'secondary'}
                style={styles.action}
                onPress={() =>
                  router.push({ pathname: '/expense/new', params: { friendId: user.id } })
                }
              />
            </View>

            {breakdown.length > 0 && (
              <>
                <SectionLabel>Where it comes from</SectionLabel>
                {breakdown.map(([groupId, value]) => {
                  const group = ledger.groups.find((g) => g.id === groupId);
                  const w = balanceWords(value);
                  return (
                    <LedgerRow
                      key={groupId ?? 'direct'}
                      minor={Math.abs(value)}
                      title={group ? group.name : 'Just the two of you'}
                      meta={group ? 'Group' : 'Outside groups'}
                      note={{ text: w.phrase, color: w.color }}
                      onPress={group ? () => router.push(`/group/${group.id}`) : undefined}
                    />
                  );
                })}
              </>
            )}

            {items.length > 0 && <SectionLabel aside={`${items.length}`}>Together</SectionLabel>}
          </>
        }
        renderItem={({ item, index }) =>
          item.kind === 'expense' ? (
            <ExpenseRow expense={item.expense} ledger={ledger} showDate index={index} />
          ) : (
            <PaymentRow payment={item.payment} ledger={ledger} showDate index={index} />
          )
        }
        ListFooterComponent={
          <>
            {expenses.length > 10 ? (
              <ActionRow
                icon="tab"
                title={`See all ${expenses.length} expenses`}
                meta="Search, and filter by date or kind"
                onPress={() => router.push({ pathname: '/expenses', params: { person: user.id } })}
              />
            ) : null}
            <View style={styles.danger}>
              <Button
                label={`Remove ${first}`}
                icon="removePerson"
                variant="dangerGhost"
                loading={remove.isPending}
                onPress={confirmRemove}
              />
            </View>
            <Watermark />
          </>
        }
        ListFooterComponentStyle={{ flex: 1, justifyContent: 'space-between' }}
        ListEmptyComponent={
          <EmptyState
            art={[
              { icon: 'food', color: CATEGORY_META.food.color },
              { icon: 'person', color: personColor(user.name) },
              { icon: 'fun', color: CATEGORY_META.fun.color },
            ]}
            title={`Nothing with ${user.name.split(' ')[0]} yet`}
            body="Expenses you share with them, and money given between you, show up here."
            primary={{
              label: `Split a bill with ${user.name.split(' ')[0]}`,
              icon: 'plus',
              onPress: () =>
                router.push({ pathname: '/expense/new', params: { friendId: user.id } }),
            }}
          />
        }
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  identity: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    paddingHorizontal: Spacing.four,
    paddingBottom: Spacing.two,
  },
  name: { flex: 1 },
  upi: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    minHeight: 44,
    paddingHorizontal: Spacing.four,
  },
  upiText: { flexShrink: 1 },
  actions: { flexDirection: 'row', gap: Spacing.two, padding: Spacing.four },
  action: { flex: 1 },
  danger: { paddingHorizontal: Spacing.four, paddingTop: Spacing.five },
});
