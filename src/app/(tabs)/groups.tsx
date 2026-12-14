import { router } from 'expo-router';
import { useState } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';

import { useLedger } from '@/api';
import { AvatarStack } from '@/components/avatar';
import { ActionRow } from '@/components/action-row';
import { IconButton } from '@/components/button';
import { LedgerRow } from '@/components/ledger-row';
import { Refresh } from '@/components/refresh';
import { SearchField } from '@/components/search-field';
import { EmptyState, ErrorState, Loading, Screen } from '@/components/screen';
import { Text } from '@/components/text';
import { TopBar } from '@/components/top-bar';
import { Watermark } from '@/components/watermark';
import { Spacing } from '@/constants/theme';
import { CATEGORY_META } from '@/features/ledger/categories';
import { groupWords } from '@/features/ledger/balance-words';
import { groupSummary } from '@/features/ledger/derive';
import { useCurrency } from '@/features/settings/currency';
import { formatMoney } from '@/lib/money';
import { matchesQuery } from '@/lib/search';

/** One line per group: your position in it, and how much the group has spent. */
export default function GroupsScreen() {
  const currency = useCurrency();
  const { data: ledger, error, isPending, refetch } = useLedger();
  const [query, setQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const bar = (
    <TopBar
      title="Groups"
      right={
        <>
          {(ledger?.groups.length ?? 0) > 1 ? (
            <IconButton icon="search" label="Search groups" onPress={() => setSearchOpen(true)} />
          ) : null}
          <IconButton icon="scan" label="Join a group" onPress={() => router.push('/scan')} />
          <IconButton icon="plus" label="New group" onPress={() => router.push('/group/new')} />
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

  const searching = query.trim().length > 0;
  const nameOf = (id: string) =>
    id === ledger.me.id ? ledger.me.name : (ledger.users[id]?.name ?? '');
  // A group is found by its name or by anyone in it.
  const groups = ledger.groups.filter((g) =>
    matchesQuery([g.name, ...g.memberIds.map(nameOf)].join(' '), query),
  );

  return (
    <Screen>
      {bar}
      <FlatList
        style={{ flex: 1 }}
        data={groups}
        ListHeaderComponent={
          searchOpen ? (
            <SearchField
              value={query}
              onChangeText={setQuery}
              placeholder="Search groups or people in them"
              autoFocus
              onCancel={() => setSearchOpen(false)}
            />
          ) : undefined
        }
        keyExtractor={(g) => g.id}
        refreshControl={<Refresh onRefresh={refetch} />}
        contentContainerStyle={{ flexGrow: 1 }}
        renderItem={({ item, index }) => {
          const { myNet, spentMinor } = groupSummary(ledger, item);
          const words = groupWords(myNet);
          return (
            <LedgerRow
              index={index}
              minor={Math.abs(myNet)}
              numeralColor={myNet === 0 ? 'settled' : 'text'}
              title={item.name}
              meta={
                <View style={styles.meta}>
                  <AvatarStack
                    size={22}
                    names={item.memberIds.map((id) =>
                      id === ledger.me.id ? ledger.me.name : (ledger.users[id]?.name ?? '?'),
                    )}
                    images={item.memberIds.map((id) => ledger.users[id]?.image)}
                  />
                  <Text variant="meta">{formatMoney(spentMinor, currency.code)} spent</Text>
                </View>
              }
              note={{ text: words.phrase, color: words.color }}
              onPress={() => router.push(`/group/${item.id}`)}
            />
          );
        }}
        ListFooterComponent={
          <>
            <View>
              {ledger.groups.length > 0 && !searching ? (
                <>
                  <ActionRow
                    icon="plus"
                    title="Start a group"
                    meta="For a trip, a flat, a regular dinner"
                    onPress={() => router.push('/group/new')}
                  />
                  <ActionRow
                    icon="scan"
                    title="Join with a code"
                    meta="Scan a group’s QR"
                    onPress={() => router.push('/scan')}
                  />
                </>
              ) : null}
            </View>
            <Watermark />
          </>
        }
        ListFooterComponentStyle={{ flex: 1, justifyContent: 'space-between' }}
        ListEmptyComponent={
          searching ? (
            <Text variant="meta" style={styles.none}>
              No group matches “{query.trim()}”.
            </Text>
          ) : (
            <EmptyState
              art={[
                { icon: 'travel', color: CATEGORY_META.travel.color },
                { icon: 'group', color: '#FFD3DE' },
                { icon: 'stay', color: CATEGORY_META.stay.color },
              ]}
              title="No groups yet"
              body="Make one for a trip, a flat or Friday dinners. Everyone in it splits from the same tab."
              primary={{
                label: 'Start a group',
                icon: 'plus',
                onPress: () => router.push('/group/new'),
              }}
              secondary={{
                label: 'Join with a code',
                icon: 'scan',
                onPress: () => router.push('/scan'),
              }}
            />
          )
        }
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  meta: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 4 },
  none: { paddingHorizontal: Spacing.four, paddingVertical: Spacing.three },
});
