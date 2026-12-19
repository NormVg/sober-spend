import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useLedger, useUpdateProfile } from '@/api';
import { Button } from '@/components/button';
import { showError } from '@/components/dialog';
import { Field } from '@/components/field';
import { useNudge } from '@/components/micro';
import { riseIn } from '@/components/motion';
import { Pass } from '@/components/pass';
import { Loading } from '@/components/screen';
import { StickyFooter } from '@/components/sticky-footer';
import { Success } from '@/components/success';
import { Text } from '@/components/text';
import { Colors, Spacing } from '@/constants/theme';
import { normalizeUpiId } from '@/domain/upi';
import { useCurrency } from '@/features/settings/currency';
import { feel } from '@/lib/feel';
import { parseMinor } from '@/lib/money';
import { goBack } from '@/lib/navigation';
import { play } from '@/lib/sound';
import { useOnboardingStore } from '@/stores/onboarding';

const MAX_BUDGET_MINOR = 10_000_000_00;
const STEPS = ['name', 'budget', 'upi', 'friend', 'done'] as const;
type Step = (typeof STEPS)[number];

const finish = () => useOnboardingStore.setState({ setupDone: true });

/**
 * First-time setup for a new account, one question a screen: your name, a monthly budget,
 * your UPI ID, your first friend. Every step but the name can be skipped, and "Skip" at the
 * top jumps to the end. It ends on "You're all set".
 */
export default function SetupScreen() {
  const insets = useSafeAreaInsets();
  const currency = useCurrency();
  const { data: ledger } = useLedger();
  const update = useUpdateProfile();
  const [step, setStep] = useState<Step>('name');
  const [name, setName] = useState<string | null>(null);
  const [budgetText, setBudgetText] = useState('');
  const [upi, setUpi] = useState('');
  const [nudge, nudgeField] = useNudge();

  if (!ledger) return <Loading />;
  const me = ledger.me;
  const index = STEPS.indexOf(step);
  const next = () => setStep(STEPS[index + 1]);
  const skipAll = () => {
    finish();
    setStep('done');
  };

  const notQuite = () => {
    nudgeField();
    feel.notQuite();
    play('notQuite');
  };

  /** Saves one field, then moves on. Empty optional fields just move on. */
  const save = (patch: Parameters<typeof update.mutate>[0] | null) => {
    if (!patch) return next();
    update.mutate(patch, {
      onSuccess: () => {
        feel.tap();
        next();
      },
      onError: (e) => showError('Couldn’t save that', e.message),
    });
  };

  const typedName = (name ?? me.name).trim();
  const budget = budgetText.trim() ? parseMinor(budgetText.trim()) : null;
  const upiId = upi.trim() ? normalizeUpiId(upi.trim()) : null;

  const onContinue = () => {
    if (step === 'name') {
      if (!typedName) return notQuite();
      return save(typedName !== me.name ? { name: typedName } : null);
    }
    if (step === 'budget') {
      if (!budgetText.trim()) return next();
      if (budget === null || budget < 100 || budget > MAX_BUDGET_MINOR) return notQuite();
      return save({ monthlyBudgetMinor: budget });
    }
    if (step === 'upi') {
      if (!upi.trim()) return next();
      if (!upiId) return notQuite();
      return save({ upiId });
    }
    if (step === 'friend') {
      finish();
      return next();
    }
  };

  if (step === 'done')
    return (
      <View style={styles.sheet}>
        <Success
          mark={{ kind: 'coin' }}
          title="You’re all set"
          line="Add what you spent today, or scan a shop’s UPI code to pay and record it at once."
          primary={{
            label: 'Add an expense',
            onPress: () => {
              finish();
              router.replace('/expense/new');
            },
          }}
          secondary={{
            label: 'Go to my tab',
            onPress: () => {
              finish();
              goBack();
            },
          }}
        />
      </View>
    );

  const QUESTIONS: Record<Exclude<Step, 'done'>, { title: string; line: string }> = {
    name: {
      title: 'What should friends call you?',
      line: 'They see this name on splits and on your code. Your Google name stays as it is.',
    },
    budget: {
      title: 'Set a monthly budget?',
      line: 'Only you see it. Home shows how much is left and how the month is going.',
    },
    upi: {
      title: 'Your UPI ID?',
      line: 'So friends can pay you back from any UPI app, straight from Settle up.',
    },
    friend: {
      title: 'Add your first friend',
      line: 'They scan your code, or you scan theirs. Then you can split anything between you.',
    },
  };
  const q = QUESTIONS[step];

  return (
    <View style={[styles.sheet, { paddingTop: insets.top + Spacing.two }]}>
      <View style={styles.top}>
        <View style={styles.dots}>
          {STEPS.slice(0, -1).map((s, i) => (
            <View key={s} style={[styles.dot, i <= index && styles.dotOn]} />
          ))}
        </View>
        {step !== 'name' ? (
          <Pressable
            onPress={skipAll}
            hitSlop={12}
            accessibilityRole="button"
            accessibilityLabel="Skip setup">
            <Text variant="bodyStrong" color="muted">
              Skip
            </Text>
          </Pressable>
        ) : null}
      </View>

      <ScrollView
        key={step}
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets
        contentContainerStyle={styles.content}>
        <Animated.View entering={riseIn(0)} style={styles.question}>
          <Text variant="title">{q.title}</Text>
          <Text variant="body" color="muted">
            {q.line}
          </Text>
        </Animated.View>

        <Animated.View style={nudge}>
          {step === 'name' ? (
            <Field
              label="Your name"
              value={name ?? me.name}
              onChangeText={setName}
              autoFocus
              autoCapitalize="words"
              maxLength={40}
              returnKeyType="next"
              onSubmitEditing={onContinue}
            />
          ) : step === 'budget' ? (
            <Field
              label={`Monthly budget (${currency.symbol})`}
              value={budgetText}
              onChangeText={setBudgetText}
              placeholder="20,000"
              keyboardType="decimal-pad"
              autoFocus
              maxLength={14}
            />
          ) : step === 'upi' ? (
            <Field
              label="UPI ID"
              value={upi}
              onChangeText={setUpi}
              placeholder="name@bank"
              autoFocus
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="email-address"
              maxLength={100}
              returnKeyType="done"
              onSubmitEditing={onContinue}
            />
          ) : (
            <View style={styles.friend}>
              <Pass eyebrow="Friends scan this" name={me.name} code={me.code} upiId={me.upiId} />
              <Button
                label="Scan a friend’s code"
                icon="scan"
                variant="secondary"
                onPress={() => router.push('/scan')}
              />
            </View>
          )}
        </Animated.View>
      </ScrollView>

      <StickyFooter>
        <Button
          label={
            step === 'friend'
              ? 'Done'
              : (step === 'budget' && !budgetText.trim()) || (step === 'upi' && !upi.trim())
                ? 'Not now'
                : 'Continue'
          }
          variant={
            (step === 'budget' && !budgetText.trim()) || (step === 'upi' && !upi.trim())
              ? 'secondary'
              : 'primary'
          }
          onPress={onContinue}
          loading={update.isPending}
          loadingLabel="Saving…"
        />
      </StickyFooter>
    </View>
  );
}

const styles = StyleSheet.create({
  sheet: { flex: 1, backgroundColor: Colors.ink },
  top: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.four,
    minHeight: 44,
  },
  dots: { flexDirection: 'row', gap: Spacing.one },
  dot: { width: 22, height: 4, borderRadius: 2, backgroundColor: Colors.hairline },
  dotOn: { backgroundColor: Colors.rule },
  content: { padding: Spacing.four, gap: Spacing.four },
  question: { gap: Spacing.two, paddingTop: Spacing.three },
  friend: { gap: Spacing.three },
});
