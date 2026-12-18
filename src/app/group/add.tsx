import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { showError } from '@/components/dialog';
import { useAddGroupMembers, useLedger } from '@/api';
import { Avatar } from '@/components/avatar';
import { Button } from '@/components/button';
import { Icon } from '@/components/icon';
import { PressableScale } from '@/components/motion';
import { EmptyState, ErrorState, Loading } from '@/components/screen';
import { SearchField } from '@/components/search-field';
import { SheetHeader } from '@/components/sheet-header';
import { StickyFooter } from '@/components/sticky-footer';
import { showToast } from '@/components/toast';
import { Text } from '@/components/text';
import { Colors, Radius, Spacing } from '@/constants/theme';
import type { Ledger, UserId } from '@/domain/types';
import { goBack } from '@/lib/navigation';
import { peopleCount } from '@/lib/plural';
import { matchesQuery } from '@/lib/search';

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
        <Text style={styles.missing}>This group isn’t in your tab any more.</Text>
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
  const [query, setQuery] = useState('');
  const me = ledger.me.id;
  const group = ledger.groups.find((g) => g.id === groupId)!;

  const connected = new Set(ledger.friendIds);
  for (const g of ledger.groups) for (const id of g.memberIds) if (id !== me) connected.add(id);
  const nameOf = (id: UserId) => ledger.users[id]?.name ?? 'Someone';
  const candidates = [...connected]
    .filter((id) => !group.memberIds.includes(id))
    .filter((id) => picked.includes(id) || matchesQuery(nameOf(id), query))
    .sort((a, b) => nameOf(a).localeCompare(nameOf(b)));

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

  if (candidates.length === 0 && picked.length === 0)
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
        {candidates.length > 0 ? (
          <SearchField
            value={query}
            onChangeText={setQuery}
            placeholder="Search your people"
            inset={false}
          />
        ) : null}
        <View style={styles.list}>
          {candidates.map((id, i) => {
            const included = picked.includes(id);
            return (
              <PressableScale
                key={id}
                onPress={() => toggle(id)}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: included }}
                accessibilityLabel={nameOf(id)}
                style={[styles.row, i > 0 && styles.divider]}>
                <View style={[styles.tick, included && styles.tickOn]}>
                  {included && <Icon name="check" size={14} color={Colors.onBlush} />}
                </View>
                <Avatar name={nameOf(id)} image={ledger.users[id]?.image} size={30} />
                <Text variant="bodyStrong" color={included ? 'text' : 'muted'} numberOfLines={1}>
                  {nameOf(id)}
                </Text>
              </PressableScale>
            );
          })}
        </View>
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
  content: { padding: Spacing.four, gap: Spacing.three },
  list: { backgroundColor: Colors.surface, borderRadius: Radius.md, borderCurve: 'continuous' },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    paddingHorizontal: Spacing.three,
    minHeight: 60,
  },
  divider: { borderTopWidth: StyleSheet.hairlineWidth * 2, borderTopColor: Colors.hairline },
  tick: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: Colors.faint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tickOn: { backgroundColor: Colors.blush, borderColor: Colors.blush },
  missing: { padding: Spacing.four },
});
