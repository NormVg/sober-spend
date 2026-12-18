import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { showError } from '@/components/dialog';
import { useCreateGroup, useLedger } from '@/api';
import { Avatar } from '@/components/avatar';
import { Button } from '@/components/button';
import { Icon } from '@/components/icon';
import { PressableScale } from '@/components/motion';
import { SearchField } from '@/components/search-field';
import { Field } from '@/components/field';
import { SheetHeader } from '@/components/sheet-header';
import { StickyFooter } from '@/components/sticky-footer';
import { showToast } from '@/components/toast';
import { Text } from '@/components/text';
import { Colors, Radius, Spacing } from '@/constants/theme';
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
        onError: (e) => showError('Couldn’t create the group', e.message),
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
          {ledger && ledger.friendIds.length > 0 ? (
            <SearchField
              value={query}
              onChangeText={setQuery}
              placeholder="Search your people"
              inset={false}
            />
          ) : null}
          {ledger && ledger.friendIds.length > 0 ? (
            <View style={styles.list}>
              {ledger.friendIds
                .filter(
                  (id) => members.includes(id) || matchesQuery(ledger.users[id]?.name ?? '', query),
                )
                .map((id, i) => {
                  const included = members.includes(id);
                  return (
                    <PressableScale
                      key={id}
                      onPress={() => toggle(id)}
                      accessibilityRole="checkbox"
                      accessibilityState={{ checked: included }}
                      accessibilityLabel={ledger.users[id]?.name ?? 'Someone'}
                      style={[styles.row, i > 0 && styles.divider]}>
                      <View style={[styles.tick, included && styles.tickOn]}>
                        {included && <Icon name="check" size={14} color={Colors.onBlush} />}
                      </View>
                      <Avatar
                        name={ledger.users[id]?.name ?? 'Someone'}
                        image={ledger.users[id]?.image}
                        size={30}
                      />
                      <Text
                        variant="bodyStrong"
                        color={included ? 'text' : 'muted'}
                        numberOfLines={1}>
                        {ledger.users[id]?.name ?? 'Someone'}
                      </Text>
                    </PressableScale>
                  );
                })}
            </View>
          ) : (
            <Text variant="meta">
              No friends yet. Make the group now and share its code: anyone who scans it joins.
            </Text>
          )}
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
});
