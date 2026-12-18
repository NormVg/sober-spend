import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { showError } from '@/components/dialog';
import { useAddGroupMembers, useLedger } from '@/api';
import { Button } from '@/components/button';
import { NoMatch, PickCard, PickRow, ShowAllRow, usePickList } from '@/components/pick-list';
import { EmptyState, ErrorState, Loading } from '@/components/screen';
import { SheetHeader } from '@/components/sheet-header';
import { StickyFooter } from '@/components/sticky-footer';
import { showToast } from '@/components/toast';
import { Text } from '@/components/text';
import { Colors, Spacing } from '@/constants/theme';
import type { Ledger, UserId } from '@/domain/types';
import { recentPeople } from '@/features/ledger/recent-people';
import { goBack } from '@/lib/navigation';
import { peopleCount } from '@/lib/plural';

export default function AddPeopleScreen() {
  const { groupId } = useLocalSearchParams<{ groupId: string }>();
  const { data: ledger, error, isPending, refetch } = useLedger();
  const group = ledger?.groups.find((g) => g.id === groupId);

  return (
    <View style={styles.sheet}>
      <SheetHeader title="Add people" />
      {isPending ? (
        <Loading />
      ) : error ? (
        <ErrorState error={error} onRetry={() => void refetch()} />
      ) : group ? (
        <AddPeopleForm ledger={ledger} groupId={group.id} groupName={group.name} />
      ) : (
        <EmptyState
          art={[
            { icon: 'person', color: Colors.faint },
            { icon: 'group', color: Colors.muted },
            { icon: 'person', color: Colors.faint },
          ]}
          title="This group is gone"
          body="It isn’t in your tab anymore, so there’s no one to add."
          primary={{ label: 'Back to groups', onPress: () => goBack('/groups') }}
        />
      )}
    </View>
  );
}

/**
 * Everyone you're connected to, straight into the group: no code to scan. The list is your
 * friends plus anyone you already share a group with, minus the people already in this one.
 */
function AddPeopleForm({
  ledger,
  groupId,
  groupName,
}: {
  ledger: Ledger;
  groupId: string;
  groupName: string;
}) {
  const add = useAddGroupMembers();
  const [picked, setPicked] = useState<UserId[]>([]);
  const me = ledger.me.id;
  const group = ledger.groups.find((g) => g.id === groupId)!;

  const connected = new Set(ledger.friendIds);
  for (const g of ledger.groups) for (const id of g.memberIds) if (id !== me) connected.add(id);
  const nameOf = (id: UserId) => ledger.users[id]?.name ?? 'Someone';
  const candidates = [...connected].filter((id) => !group.memberIds.includes(id));
  const list = usePickList({
    ids: candidates,
    selected: picked,
    rank: recentPeople(ledger.expenses, me),
    nameOf,
  });

  const toggle = (id: UserId) =>
    setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));

  const save = () =>
    add.mutate(
      { groupId, userIds: picked },
      {
        onSuccess: () => {
          goBack();
          showToast(`${peopleCount(picked.length)} added to ${groupName}`);
        },
        onError: (e) => showError('Couldn’t add people', e.message),
      },
    );

  if (candidates.length === 0)
    return (
      <EmptyState
        art={[
          { icon: 'person', color: Colors.faint },
          { icon: 'group', color: Colors.muted },
          { icon: 'person', color: Colors.faint },
        ]}
        title="Everyone you know is here"
        body="You’ve already added everyone you’re connected to. Anyone else can join by scanning the group’s code."
        primary={{
          label: 'Invite with a code',
          icon: 'qr',
          onPress: () => router.replace({ pathname: '/qr', params: { groupId } }),
        }}
        secondary={{ label: 'Not now', onPress: () => goBack() }}
      />
    );

  return (
    <>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets
        contentContainerStyle={styles.content}>
        <PickCard
          search={
            list.searchable
              ? {
                  value: list.query,
                  onChangeText: list.setQuery,
                  placeholder: 'Search your people',
                }
              : undefined
          }>
          {list.rows.length === 0 ? <NoMatch query={list.query} /> : null}
          {list.rows.map((id, i) => (
            <PickRow
              key={id}
              label={nameOf(id)}
              avatar={{ name: nameOf(id), image: ledger.users[id]?.image }}
              checked={picked.includes(id)}
              onPress={() => toggle(id)}
              divider={i > 0}
              entering={list.entering(id)}
            />
          ))}
          {list.hidden > 0 ? (
            <ShowAllRow total={list.total} hidden={list.hidden} onPress={list.expand} />
          ) : null}
        </PickCard>
        <Text variant="meta">Anyone else can join later by scanning the group’s code.</Text>
      </ScrollView>
      <StickyFooter>
        <Button
          label={picked.length === 0 ? 'Add people' : `Add ${peopleCount(picked.length)}`}
          onPress={save}
          disabled={picked.length === 0}
          loading={add.isPending}
        />
      </StickyFooter>
    </>
  );
}

const styles = StyleSheet.create({
  sheet: { flex: 1, backgroundColor: Colors.ink },
  content: { padding: Spacing.four, paddingBottom: Spacing.five, gap: Spacing.three },
});
