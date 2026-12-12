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
import { balanceWords } from '@/features/ledger/balance-words';
import { peopleBalances, sharedExpenses } from '@/features/ledger/derive';
import { CATEGORY_META } from '@/features/ledger/categories';
import { ExpenseRow } from '@/features/ledger/expense-row';

/** Everything between you and one person: each group, plus expenses outside groups. */
export default function PersonScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data: ledger, error, isPending, refetch } = useLedger();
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
          secondary={{ label: 'Back to people', onPress: () => router.back() }}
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
        : 'All settled up';
  const breakdown = [...byGroup.entries()].filter(([, v]) => v !== 0);
  const expenses = sharedExpenses(ledger, user.id);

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
            <View style={styles.identity}>
              <Avatar name={user.name} size={52} />
              <Text variant="title" numberOfLines={1} style={styles.name}>
                {user.name}
              </Text>
            </View>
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

            {expenses.length > 0 && (
              <SectionLabel aside={`${expenses.length}`}>Together</SectionLabel>
            )}
          </>
        }
        renderItem={({ item, index }) => (
          <ExpenseRow expense={item} ledger={ledger} showDate index={index} />
        )}
        ListEmptyComponent={
          <EmptyState
            art={[
              { icon: 'food', color: CATEGORY_META.food.color },
              { icon: 'person', color: personColor(user.name) },
              { icon: 'fun', color: CATEGORY_META.fun.color },
            ]}
            title={`Nothing with ${user.name.split(' ')[0]} yet`}
            body="Split a bill with them and it shows here, along with what each of you owes."
            primary={{
              label: `Split something with ${user.name.split(' ')[0]}`,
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
  actions: { flexDirection: 'row', gap: Spacing.two, padding: Spacing.four },
  action: { flex: 1 },
});
