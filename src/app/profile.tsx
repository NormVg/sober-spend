import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { showError } from '@/components/dialog';
import { useLedger, useUpdateProfile } from '@/api';
import { Avatar } from '@/components/avatar';
import { Button } from '@/components/button';
import { Field } from '@/components/field';
import { SheetHeader } from '@/components/sheet-header';
import { StickyFooter } from '@/components/sticky-footer';
import { Text } from '@/components/text';
import { showToast } from '@/components/toast';
import { Colors, Spacing } from '@/constants/theme';
import { goBack } from '@/lib/navigation';

/** Edit profile: the name friends see on splits and on your code, beside your photo. */
export default function ProfileScreen() {
  const { data: ledger } = useLedger();
  const update = useUpdateProfile();
  const current = ledger?.me.name ?? '';
  const [name, setName] = useState(current);
  const trimmed = name.trim();

  const save = () =>
    update.mutate(
      { name: trimmed },
      {
        onSuccess: (me) => {
          goBack();
          showToast(`Name changed to ${me.name}`);
        },
        onError: (e) => showError('Couldn’t save your name', e.message),
      },
    );

  return (
    <View style={styles.sheet}>
      <SheetHeader title="Edit profile" />
      <ScrollView
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets
        contentContainerStyle={styles.content}>
        <View style={styles.photo}>
          <Avatar name={trimmed || current} image={ledger?.me.image} size={96} />
          <Text variant="meta" style={styles.center}>
            {ledger?.me.image
              ? 'Your photo comes from Google. To change it, update it in your Google account, then sign out and back in.'
              : 'Your initials show here. Add a photo to your Google account, then sign out and back in to use it.'}
          </Text>
        </View>
        <Field
          label="Your name"
          value={name}
          onChangeText={setName}
          placeholder="What friends call you"
          autoFocus
          autoCapitalize="words"
          maxLength={40}
          returnKeyType="done"
          onSubmitEditing={() => {
            if (trimmed && trimmed !== current) save();
          }}
        />
        <Text variant="meta">
          Friends see this name on expenses, balances and your code. Your Google name isn’t changed.
        </Text>
      </ScrollView>
      <StickyFooter>
        <Button
          label="Save"
          onPress={save}
          disabled={!trimmed || trimmed === current}
          loading={update.isPending}
        />
      </StickyFooter>
    </View>
  );
}

const styles = StyleSheet.create({
  sheet: { flex: 1, backgroundColor: Colors.ink },
  content: { padding: Spacing.four, gap: Spacing.three },
  photo: { alignItems: 'center', gap: Spacing.three, paddingVertical: Spacing.three },
  center: { textAlign: 'center' },
});
