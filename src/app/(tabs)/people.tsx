import { router } from 'expo-router';
import { useState } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';

import { useLedger } from '@/api';
import { Avatar, personColor } from '@/components/avatar';
import { ActionRow } from '@/components/action-row';
import { IconButton } from '@/components/button';
import { Hero } from '@/components/hero';
import { LedgerRow } from '@/components/ledger-row';
import { Refresh } from '@/components/refresh';
import { SearchField } from '@/components/search-field';
import { EmptyState, ErrorState, Loading, Screen } from '@/components/screen';
import { SectionLabel } from '@/components/section-label';
import { Text } from '@/components/text';
import { TopBar } from '@/components/top-bar';
import { Watermark } from '@/components/watermark';
import { Spacing } from '@/constants/theme';
import { balanceWords } from '@/features/ledger/balance-words';
import { peopleBalances, totals } from '@/features/ledger/derive';
import { useCurrency } from '@/features/settings/currency';
import { formatMoney } from '@/lib/money';
import { matchesQuery } from '@/lib/search';

/** Person-wise view: one line per person, combining every group and direct expense. */
export default function PeopleScreen() {
  const currency = useCurrency();
  const { data: ledger, error, isPending, refetch } = useLedger();
  const [query, setQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const bar = (
    <TopBar
      title="People"
      right={
        <>
          {(ledger?.friendIds.length ?? 0) > 1 ? (
            <IconButton icon="search" label="Search people" onPress={() => setSearchOpen(true)} />
          ) : null}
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

  const everyone = peopleBalances(ledger);
  const { owedToMe, iOwe, net } = totals(everyone);
  const people = everyone.filter((p) => matchesQuery(p.user.name, query));
  const searching = query.trim().length > 0;
  const words = balanceWords(net);

  return (
    <Screen>
      {bar}
      <FlatList
        style={{ flex: 1 }}
        data={people}
        keyExtractor={(p) => p.user.id}
        refreshControl={<Refresh onRefresh={refetch} />}
        contentContainerStyle={{ flexGrow: 1 }}
        ListHeaderComponent={
          everyone.length > 0 ? (
            <>
              <Hero
                label={net > 0 ? 'You’re owed overall' : net < 0 ? 'You owe overall' : 'Settled up'}
                minor={Math.abs(net)}
                color={net === 0 ? 'settled' : words.color}
                caption={
                  <View style={styles.split}>
                    <Text variant="meta">
                      <Text variant="meta" color={owedToMe ? 'owed' : 'muted'}>
                        {formatMoney(owedToMe, currency.code)}
                      </Text>{' '}
                      coming in
                    </Text>
                    <Text variant="meta">
                      <Text variant="meta" color={iOwe ? 'owe' : 'muted'}>
                        {formatMoney(iOwe, currency.code)}
                      </Text>{' '}
                      going out
                    </Text>
                  </View>
                }
              />
              <SectionLabel aside={`${people.length}`}>Everyone</SectionLabel>
              {searchOpen ? (
                <SearchField
                  value={query}
                  onChangeText={setQuery}
                  placeholder="Search people"
                  autoFocus
                  onCancel={() => setSearchOpen(false)}
                />
              ) : null}
            </>
          ) : undefined
        }
        renderItem={({ item, index }) => {
          const w = balanceWords(item.balanceMinor);
          const groups = [...item.byGroup.keys()].filter((k) => k !== null).length;
          return (
            <LedgerRow
              index={index}
              leading={<Avatar name={item.user.name} image={item.user.image} />}
              minor={Math.abs(item.balanceMinor)}
              numeralColor={item.balanceMinor === 0 ? 'settled' : 'text'}
              title={item.user.name}
              meta={
                groups > 0
                  ? `${groups} shared ${groups === 1 ? 'group' : 'groups'}`
                  : 'No shared groups'
              }
              note={{ text: w.phrase, color: w.color }}
              onPress={() => router.push(`/person/${item.user.id}`)}
            />
          );
        }}
        ListFooterComponent={
          <>
            {everyone.length > 0 && !searching ? (
              <ActionRow
                icon="invite"
                title="Add a friend"
                meta="Scan their code, or show them yours"
                onPress={() => router.push('/scan')}
              />
            ) : null}
            <Watermark />
          </>
        }
        ListFooterComponentStyle={{ flex: 1, justifyContent: 'space-between' }}
        ListEmptyComponent={
          searching ? (
            <Text variant="meta" style={styles.none}>
              No one called “{query.trim()}”. Add them with their code.
            </Text>
          ) : (
            <EmptyState
              art={[
                { icon: 'person', color: personColor('Aman') },
                { icon: 'scan', color: '#FFD3DE' },
                { icon: 'person', color: personColor('Zoya') },
              ]}
              title="No one to split with yet"
              body="Scan a friend’s code, or have them scan yours. Your balance with each person shows here."
              primary={{
                label: 'Scan a friend’s code',
                icon: 'scan',
                onPress: () => router.push('/scan'),
              }}
              secondary={{ label: 'Show my code', icon: 'qr', onPress: () => router.push('/you') }}
            />
          )
        }
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  split: { flexDirection: 'row', gap: Spacing.three },
  none: { paddingHorizontal: Spacing.four, paddingVertical: Spacing.three },
});
