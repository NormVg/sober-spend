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
import { normalizeUpiId } from '@/domain/upi';
import { goBack } from '@/lib/navigation';

/**
 * Edit profile: the name friends see on splits and on your code, beside your photo, and the
 * UPI ID they pay you at when they settle up.
 */
export default function ProfileScreen() {
  const { data: ledger } = useLedger();
  const update = useUpdateProfile();
  const current = ledger?.me.name ?? '';
  const currentUpi = ledger?.me.upiId ?? '';
  const [name, setName] = useState(current);
  const [upi, setUpi] = useState(currentUpi);
  const trimmed = name.trim();
  const upiTyped = upi.trim();
  const upiId = upiTyped ? normalizeUpiId(upiTyped) : null;
  const upiInvalid = !!upiTyped && !upiId;

  const nameChanged = !!trimmed && trimmed !== current;
  const upiChanged = (upiId ?? '') !== currentUpi && !upiInvalid;
  const canSave = !!trimmed && !upiInvalid && (nameChanged || upiChanged);

  const save = () => {
    if (!canSave) return;
    update.mutate(
      { ...(nameChanged && { name: trimmed }), ...(upiChanged && { upiId }) },
      {
        onSuccess: () => {
          goBack();
          showToast(
            upiChanged && !nameChanged
              ? upiId
                ? 'UPI ID saved'
                : 'UPI ID removed'
              : 'Profile saved',
          );
        },
        onError: (e) => showError('Couldn’t save your profile', e.message),
      },
    );
  };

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
          returnKeyType="next"
        />
        <Text variant="meta">
          Friends see this name on expenses, balances and your code. Your Google name isn’t changed.
        </Text>

        <Field
          label="UPI ID"
          value={upi}
          onChangeText={setUpi}
          placeholder="name@bank"
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType="email-address"
          maxLength={100}
          returnKeyType="done"
          onSubmitEditing={save}
        />
        <Text variant="meta" color={upiInvalid ? 'owe' : undefined}>
          {upiInvalid
            ? 'That doesn’t look like a UPI ID. It looks like name@bank — find it in your UPI app’s profile.'
            : 'Optional. Friends you split with can pay you here from Settle up, and it shows on your code. Leave it empty to remove it.'}
        </Text>
      </ScrollView>
      <StickyFooter>
        <Button label="Save" onPress={save} disabled={!canSave} loading={update.isPending} />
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
