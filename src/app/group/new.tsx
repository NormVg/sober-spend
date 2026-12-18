import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { showError } from '@/components/dialog';
import { useCreateGroup, useLedger } from '@/api';
import { Button } from '@/components/button';
import { Field } from '@/components/field';
import { NoMatch, PickCard, PickRow, ShowAllRow, usePickList } from '@/components/pick-list';
import { SheetHeader } from '@/components/sheet-header';
import { StickyFooter } from '@/components/sticky-footer';
import { Success } from '@/components/success';
import { showToast } from '@/components/toast';
import { Text } from '@/components/text';
import { Colors, Spacing } from '@/constants/theme';
import { successWords } from '@/domain/joining';
import type { Group, UserId } from '@/domain/types';
import { recentPeople } from '@/features/ledger/recent-people';
import { lastGroupSetting } from '@/features/settings/last-group';
import { goBack } from '@/lib/navigation';

export default function NewGroupScreen() {
  const { from } = useLocalSearchParams<{ from?: string }>();
  const { data: ledger } = useLedger();
  const create = useCreateGroup();
  const insets = useSafeAreaInsets();
  // Made: the sheet becomes the success screen, with the two next steps.
  const [made, setMade] = useState<Group | null>(null);
  const [name, setName] = useState('');
  const [members, setMembers] = useState<UserId[]>([]);
  const nameOf = (id: UserId) => ledger?.users[id]?.name ?? 'Someone';
  const friends = ledger?.friendIds ?? [];
  const list = usePickList({
    ids: friends,
    selected: members,
    rank: ledger ? recentPeople(ledger.expenses, ledger.me.id) : [],
    nameOf,
  });

  const toggle = (id: UserId) =>
    setMembers((m) => (m.includes(id) ? m.filter((x) => x !== id) : [...m, id]));

  const save = () =>
    create.mutate(
      { name, memberIds: members },
      {
        onSuccess: (group) => {
          // Started from the expense form: go back to it with this group selected.
          if (from === 'expense') {
            goBack();
            lastGroupSetting.set(group.id);
            showToast(`Created ${group.name}`);
            return;
          }
          setMade(group);
        },
        onError: (e) => showError('Couldn’t create the group', e.message),
      },
    );

  if (made) {
    const w = successWords.groupReady(made.name);
    const faces = [ledger?.me.id ?? '', ...members].flatMap((id) => {
      const u = ledger?.users[id];
      return u ? [{ name: u.name, image: u.image }] : [];
    });
    return (
      <View style={[styles.sheet, { paddingTop: insets.top, paddingBottom: insets.bottom }]}>
        <Success
          mark={{ kind: 'group', members: faces }}
          title={w.title}
          line={w.line}
          primary={{
            label: w.primary,
            onPress: () => router.replace({ pathname: '/qr', params: { groupId: made.id } }),
          }}
          secondary={{
            label: w.secondary,
            onPress: () =>
              router.replace({ pathname: '/expense/new', params: { groupId: made.id } }),
          }}
        />
      </View>
    );
  }

  return (
    <View style={styles.sheet}>
      <SheetHeader title="New group" />
      <ScrollView
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets
        contentContainerStyle={styles.content}>
        <Field
          label="Name"
          value={name}
          onChangeText={setName}
          placeholder="Goa trip, Flat 4B, Friday dinners…"
          autoFocus
          maxLength={40}
        />
        <View style={styles.block}>
          <Text variant="label">Add people</Text>
          {friends.length > 0 ? (
            <>
              <PickCard
                search={
                  list.searchable
                    ? {
                        value: list.query,
                        onChangeText: list.setQuery,
                        placeholder: 'Search people',
                      }
                    : undefined
                }>
                {list.rows.length === 0 ? <NoMatch query={list.query} /> : null}
                {list.rows.map((id, i) => (
                  <PickRow
                    key={id}
                    label={nameOf(id)}
                    avatar={{ name: nameOf(id), image: ledger?.users[id]?.image }}
                    checked={members.includes(id)}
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
            </>
          ) : (
            <Text variant="meta">
              No friends yet. Make the group now and share its code: anyone who scans it joins.
            </Text>
          )}
        </View>
      </ScrollView>
      <StickyFooter>
        <Button
          label="Create group"
          onPress={save}
          disabled={!name.trim()}
          loading={create.isPending}
        />
      </StickyFooter>
    </View>
  );
}

const styles = StyleSheet.create({
  sheet: { flex: 1, backgroundColor: Colors.ink },
  content: { padding: Spacing.four, paddingBottom: Spacing.five, gap: Spacing.four },
  block: { gap: Spacing.two },
});
