import { router, useLocalSearchParams } from 'expo-router';
import { FlatList, StyleSheet, View } from 'react-native';

import { useLedger } from '@/api';
import { Avatar, personColor } from '@/components/avatar';
import { Button, IconButton } from '@/components/button';
import { Hero } from '@/components/hero';
import { LedgerRow } from '@/components/ledger-row';
import { EmptyState, ErrorState, Loading, Screen } from '@/components/screen';
import { SectionLabel } from '@/components/section-label';
import { Refresh } from '@/components/refresh';
import { Text } from '@/components/text';
import { TopBar } from '@/components/top-bar';
import { Colors, Spacing } from '@/constants/theme';
import { groupWords } from '@/features/ledger/balance-words';
import { groupSummary } from '@/features/ledger/derive';
import { CATEGORY_META } from '@/features/ledger/categories';
import { ExpenseRow } from '@/features/ledger/expense-row';
import { useCurrency } from '@/features/settings/currency';
import { formatMoney } from '@/lib/money';

export default function GroupScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const currency = useCurrency();
  const { data: ledger, error, isPending, refetch } = useLedger();
  const bar = (
    <TopBar
      back
      right={
        <IconButton
          icon="qr"
          label="Invite people"
          onPress={() => router.push({ pathname: '/qr', params: { groupId: id } })}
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

  const group = ledger.groups.find((g) => g.id === id);
  if (!group)
    return (
      <Screen>
        {bar}
        <EmptyState
          art={[
            { icon: 'group', color: Colors.faint },
            { icon: 'group', color: Colors.muted },
            { icon: 'group', color: Colors.faint },
          ]}
          title="Group not found"
          body="You may have left it, or it was removed. Scan its code to join again."
          primary={{
            label: 'Scan a group code',
            icon: 'scan',
            onPress: () => router.push('/scan'),
          }}
          secondary={{ label: 'Back to groups', onPress: () => router.back() }}
        />
      </Screen>
    );

  const { expenses, nets, myNet, spentMinor } = groupSummary(ledger, group);
  const words = groupWords(myNet);
  const members = [...group.memberIds].sort((a, b) => (nets.get(b) ?? 0) - (nets.get(a) ?? 0));

  return (
    <Screen>
      {bar}
      <FlatList
        data={expenses}
        keyExtractor={(e) => e.id}
        refreshControl={<Refresh onRefresh={refetch} />}
        contentContainerStyle={{ paddingBottom: Spacing.six }}
        ListHeaderComponent={
          <>
            <View style={styles.heading}>
              <Text variant="title">{group.name}</Text>
              <Text variant="meta">
                {group.memberIds.length} people · {formatMoney(spentMinor, currency.code)} spent
                together
              </Text>
            </View>
            <Hero
              label={
                myNet === 0 ? 'You’re all square' : myNet > 0 ? 'You get back' : 'You owe the group'
              }
              minor={Math.abs(myNet)}
              color={myNet === 0 ? 'settled' : words.color}
            />
            <View style={styles.actions}>
              <Button
                label="Add expense"
                icon="plus"
                style={styles.action}
                onPress={() =>
                  router.push({ pathname: '/expense/new', params: { groupId: group.id } })
                }
              />
              <Button
                label="Invite"
                icon="invite"
                variant="secondary"
                style={styles.action}
                onPress={() => router.push({ pathname: '/qr', params: { groupId: group.id } })}
              />
            </View>

            <SectionLabel>Who’s where</SectionLabel>
            {members.map((memberId) => {
              const net = nets.get(memberId) ?? 0;
              const w = groupWords(net);
              const isMe = memberId === ledger.me.id;
              const name = isMe ? 'You' : (ledger.users[memberId]?.name ?? 'Someone');
              return (
                <LedgerRow
                  key={memberId}
                  leading={<Avatar name={name} />}
                  minor={Math.abs(net)}
                  numeralColor={net === 0 ? 'settled' : 'text'}
                  title={name}
                  note={{
                    text: net > 0 ? 'gets back' : net < 0 ? 'owes' : 'all square',
                    color: w.color,
                  }}
                  onPress={isMe ? undefined : () => router.push(`/person/${memberId}`)}
                />
              );
            })}

            {expenses.length > 0 && (
              <SectionLabel aside={`${expenses.length}`}>Expenses</SectionLabel>
            )}
          </>
        }
        renderItem={({ item, index }) => (
          <ExpenseRow expense={item} ledger={ledger} showDate index={index} />
        )}
        ListEmptyComponent={
          <EmptyState
            art={[
              { icon: 'stay', color: CATEGORY_META.stay.color },
              { icon: 'group', color: personColor(group.name) },
              { icon: 'food', color: CATEGORY_META.food.color },
            ]}
            title="No expenses in this group yet"
            body="Add the first one and it’s split between everyone in the group automatically."
            primary={{
              label: 'Add the first expense',
              icon: 'plus',
              onPress: () =>
                router.push({ pathname: '/expense/new', params: { groupId: group.id } }),
            }}
            secondary={{
              label: 'Invite people',
              icon: 'invite',
              onPress: () => router.push({ pathname: '/qr', params: { groupId: group.id } }),
            }}
          />
        }
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  heading: { paddingHorizontal: Spacing.four, paddingBottom: Spacing.two, gap: Spacing.one },
  actions: { flexDirection: 'row', gap: Spacing.two, padding: Spacing.four },
  action: { flex: 1 },
});
