import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Alert, ScrollView, StyleSheet, View } from 'react-native';

import { useCreateGroup, useLedger } from '@/api';
import { Button } from '@/components/button';
import { Chip } from '@/components/chip';
import { SearchField } from '@/components/search-field';
import { Field } from '@/components/field';
import { SheetHeader } from '@/components/sheet-header';
import { StickyFooter } from '@/components/sticky-footer';
import { showToast } from '@/components/toast';
import { Text } from '@/components/text';
import { Colors, Spacing } from '@/constants/theme';
import type { UserId } from '@/domain/types';
import { lastGroupSetting } from '@/features/settings/last-group';
import { goBack } from '@/lib/navigation';
import { matchesQuery } from '@/lib/search';

export default function NewGroupScreen() {
  const { from } = useLocalSearchParams<{ from?: string }>();
  const { data: ledger } = useLedger();
  const create = useCreateGroup();
  const [name, setName] = useState('');
  const [members, setMembers] = useState<UserId[]>([]);
  const [query, setQuery] = useState('');

  const toggle = (id: UserId) =>
    setMembers((m) => (m.includes(id) ? m.filter((x) => x !== id) : [...m, id]));

  const save = () =>
    create.mutate(
      { name, memberIds: members },
      {
        onSuccess: (group) => {
          goBack();
          // Started from the expense form: go back to it with this group selected.
          if (from === 'expense') lastGroupSetting.set(group.id);
          else router.push(`/group/${group.id}`);
          showToast(`${group.name} is ready`);
        },
        onError: (e) => Alert.alert('Couldn’t create group', e.message),
      },
    );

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
          {ledger && ledger.friendIds.length > 1 ? (
            <SearchField
              value={query}
              onChangeText={setQuery}
              placeholder="Search your people"
              inset={false}
            />
          ) : null}
          {ledger && ledger.friendIds.length > 0 ? (
            <View style={styles.chips}>
              {ledger.friendIds
                .filter(
                  (id) => members.includes(id) || matchesQuery(ledger.users[id]?.name ?? '', query),
                )
                .map((id) => (
                  <Chip
                    key={id}
                    label={ledger.users[id]?.name ?? 'Someone'}
                    selected={members.includes(id)}
                    onPress={() => toggle(id)}
                  />
                ))}
            </View>
          ) : null}
          <Text variant="meta">Anyone else can join later by scanning the group’s code.</Text>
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
  content: { padding: Spacing.four, gap: Spacing.four },
  block: { gap: Spacing.two },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
});
