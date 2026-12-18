import { useState } from 'react';
import Animated from 'react-native-reanimated';
import { ScrollView, StyleSheet, View } from 'react-native';

import { showError } from '@/components/dialog';
import { useLedger, useUpdateProfile } from '@/api';
import { Avatar } from '@/components/avatar';
import { Button } from '@/components/button';
import { Icon } from '@/components/icon';
import { PressableScale } from '@/components/motion';
import { Field } from '@/components/field';
import { useNudge } from '@/components/micro';
import { SheetHeader } from '@/components/sheet-header';
import { StickyFooter } from '@/components/sticky-footer';
import { Text } from '@/components/text';
import { showToast } from '@/components/toast';
import { feel } from '@/lib/feel';
import { play } from '@/lib/sound';
import { Colors, Spacing } from '@/constants/theme';
import { normalizeUpiId, parseUpiPayload } from '@/domain/upi';
import { canScanFromPhoto, scanQrFromPhoto } from '@/features/scan/photo-qr';
import { useCurrency } from '@/features/settings/currency';
import { formatDigits, parseMinor } from '@/lib/money';
import { goBack } from '@/lib/navigation';

/** The largest budget the server takes: 1 crore, in minor units. */
const MAX_BUDGET_MINOR = 10_000_000_00;

/**
 * Edit profile: the name friends see on splits and on your code, beside your photo, the
 * UPI ID they pay you at when they settle up, and your monthly budget (only you see it).
 */
export default function ProfileScreen() {
  const currency = useCurrency();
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
  const currentBudget = ledger?.me.monthlyBudgetMinor ?? null;
  const [budgetText, setBudgetText] = useState(
    currentBudget ? formatDigits(currentBudget, currency.code) : '',
  );
  const budgetTyped = budgetText.trim();
  const parsedBudget = budgetTyped ? parseMinor(budgetTyped) : null;
  const budget =
    parsedBudget !== null && parsedBudget >= 100 && parsedBudget <= MAX_BUDGET_MINOR
      ? parsedBudget
      : null;
  const budgetInvalid = !!budgetTyped && budget === null;

  const nameChanged = !!trimmed && trimmed !== current;
  const upiChanged = (upiId ?? '') !== currentUpi && !upiInvalid;
  const budgetChanged = budget !== currentBudget && !budgetInvalid;
  const canSave =
    !!trimmed && !upiInvalid && !budgetInvalid && (nameChanged || upiChanged || budgetChanged);

  // Your own payment QR (from your UPI app) carries your UPI ID: read it instead of typing it.
  const [reading, setReading] = useState(false);
  const fillFromQr = async () => {
    setReading(true);
    try {
      const codes = await scanQrFromPhoto();
      if (!codes) return;
      const payment = codes.map((c) => parseUpiPayload(c)).find((p) => p != null);
      if (!payment) {
        showError(
          'No UPI QR in that photo',
          'Choose a screenshot of your own payment QR — your UPI app shows it under your profile or “Receive money”.',
        );
        return;
      }
      setUpi(payment.pa);
      showToast('UPI ID filled in — tap Save');
    } catch (e) {
      showError('Couldn’t read that photo', e instanceof Error ? e.message : undefined);
    } finally {
      setReading(false);
    }
  };

  // "Not quite": the field the problem is in nudges, with a soft buzz and sound.
  const [upiNudge, nudgeUpi] = useNudge();
  const [budgetNudge, nudgeBudget] = useNudge();
  const notQuite = (nudge: () => void) => {
    nudge();
    feel.notQuite();
    play('notQuite');
  };

  const save = () => {
    if (upiInvalid) return notQuite(nudgeUpi);
    if (budgetInvalid) return notQuite(nudgeBudget);
    if (!canSave) return;
    // One request with only what changed. Name what was saved when it's one thing.
    const changes = [nameChanged, upiChanged, budgetChanged].filter(Boolean).length;
    const saved =
      changes > 1 || nameChanged
        ? 'Profile saved'
        : upiChanged
          ? upiId
            ? 'UPI ID saved'
            : 'UPI ID removed'
          : budget
            ? 'Budget saved'
            : 'Budget removed';
    update.mutate(
      {
        ...(nameChanged && { name: trimmed }),
        ...(upiChanged && { upiId }),
        ...(budgetChanged && { monthlyBudgetMinor: budget }),
      },
      {
        onSuccess: () => {
          goBack();
          play('saved');
          showToast(saved);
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

        <Animated.View style={upiNudge}>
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
            trailing={
              canScanFromPhoto ? (
                <PressableScale
                  onPress={() => void fillFromQr()}
                  disabled={reading}
                  accessibilityRole="button"
                  accessibilityLabel="Fill in from a QR photo"
                  hitSlop={4}
                  style={[styles.qrButton, reading && styles.qrButtonBusy]}>
                  <Icon name="photos" size={20} color={Colors.text} />
                </PressableScale>
              ) : undefined
            }
          />
        </Animated.View>
        <Text variant="meta" color={upiInvalid ? 'owe' : undefined}>
          {upiInvalid
            ? 'A UPI ID looks like name@bank. Find yours in your UPI app’s profile.'
            : 'Optional. Type it, or read it from a photo of your payment QR. Friends can then pay you from Settle up.'}
        </Text>

        <Animated.View style={budgetNudge}>
          <Field
            label={`Monthly budget (${currency.symbol})`}
            value={budgetText}
            onChangeText={setBudgetText}
            placeholder="20,000"
            keyboardType="decimal-pad"
            maxLength={14}
            returnKeyType="done"
            onSubmitEditing={save}
          />
        </Animated.View>
        <Text variant="meta" color={budgetInvalid ? 'owe' : undefined}>
          {budgetInvalid
            ? `Enter an amount from ${currency.symbol}1 to ${currency.symbol}${formatDigits(MAX_BUDGET_MINOR, currency.code)}, or leave it empty.`
            : 'Optional. Home shows how much of it you’ve used this month. Only you see it.'}
        </Text>
      </ScrollView>
      <StickyFooter>
        {/* A wrong field keeps Save tappable, so pressing it shows where the problem is. */}
        <Button
          label="Save"
          onPress={save}
          disabled={!canSave && !upiInvalid && !budgetInvalid}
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
  qrButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderCurve: 'continuous',
    backgroundColor: Colors.surfaceHigh,
    alignItems: 'center',
    justifyContent: 'center',
  },
  qrButtonBusy: { opacity: 0.5 },
});
