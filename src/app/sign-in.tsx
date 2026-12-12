import { useState } from 'react';
import { Alert, KeyboardAvoidingView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '@/components/button';
import { Field } from '@/components/field';
import { GaugeRule } from '@/components/gauge-rule';
import { Text } from '@/components/text';
import { Colors, Fonts, Spacing } from '@/constants/theme';
import { signIn } from '@/features/session/actions';
import type { AuthProvider } from '@/features/session/session';

/** A few lines of someone's tab, fading out — the app's signature, shown before anything else. */
const SAMPLE = ['1,144', '250', '30', '120', '503'];
/** How much of each sample line is "yours" — the gauge idea, shown before anything else. */
const SAMPLE_FILL = [0.34, 1, 0.5, 0.25, 1];

export default function SignInScreen() {
  const [provider, setProvider] = useState<AuthProvider | null>(null);
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);

  const finish = async () => {
    if (!provider) return;
    setBusy(true);
    try {
      await signIn(provider, name);
    } catch (e) {
      Alert.alert('Couldn’t sign in', e instanceof Error ? e.message : 'Try again.');
      setBusy(false);
    }
  };

  return (
    <SafeAreaView style={styles.screen}>
      <KeyboardAvoidingView behavior="padding" style={styles.fill}>
        <View
          style={styles.stack}
          accessible={false}
          importantForAccessibility="no-hide-descendants">
          {SAMPLE.map((n, i) => (
            <View key={n} style={{ opacity: 1 - i * 0.19 }}>
              <Text style={styles.sampleNumber}>{n}</Text>
              <GaugeRule fill={SAMPLE_FILL[i]} />
            </View>
          ))}
        </View>

        <View style={styles.bottom}>
          <Text style={styles.wordmark} accessibilityRole="header" accessibilityLabel="Sober Spend">
            sober<Text style={[styles.wordmark, { color: Colors.rule }]}>.</Text>spend
          </Text>
          {provider === null ? (
            <>
              <Text variant="meta" style={styles.tagline}>
                Split it with friends. Keep your own tab honest.
              </Text>
              <Button label="Continue with Apple" onPress={() => setProvider('apple')} />
              <Button
                label="Continue with Google"
                variant="secondary"
                onPress={() => setProvider('google')}
              />
              {__DEV__ && (
                <Text variant="meta" style={styles.note}>
                  Preview build — sign-in is simulated on this device.
                </Text>
              )}
            </>
          ) : (
            <>
              <Field
                label="What do friends call you?"
                value={name}
                onChangeText={setName}
                placeholder="Your name"
                autoFocus
                autoCapitalize="words"
                textContentType="givenName"
                returnKeyType="go"
                onSubmitEditing={finish}
                maxLength={40}
              />
              <Button
                label="Start my tab"
                onPress={finish}
                disabled={!name.trim()}
                loading={busy}
              />
              <Button label="Back" variant="ghost" onPress={() => setProvider(null)} />
            </>
          )}
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.ink },
  fill: { flex: 1 },
  /** Shrinks and clips when the keyboard opens, so the form never overlaps it. */
  stack: { flex: 1, overflow: 'hidden', paddingTop: Spacing.two },
  sampleNumber: {
    fontFamily: Fonts.bold,
    fontSize: 76,
    lineHeight: 82,
    letterSpacing: -3.5,
    color: Colors.blush,
    textAlign: 'right',
    paddingHorizontal: Spacing.four,
  },
  bottom: { padding: Spacing.four, gap: Spacing.three },
  wordmark: {
    fontFamily: Fonts.heavy,
    fontSize: 48,
    lineHeight: 56,
    letterSpacing: -2,
    color: Colors.blush,
  },
  tagline: { fontSize: 17, lineHeight: 24, marginBottom: Spacing.three },
  note: { textAlign: 'center', fontSize: 12 },
});
