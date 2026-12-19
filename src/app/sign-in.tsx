import { useState } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { showError } from '@/components/dialog';
import { Button } from '@/components/button';
import { WelcomeStory } from '@/features/onboarding/welcome-story';
import { Text } from '@/components/text';
import { Logo } from '@/components/logo';
import { LogoLoader } from '@/components/logo-loader';
import { Wordmark } from '@/components/top-bar';
import { Colors, Spacing } from '@/constants/theme';
import { signInWithGoogle } from '@/features/session/actions';

export default function SignInScreen() {
  const [busy, setBusy] = useState(false);

  const continueWithGoogle = async () => {
    setBusy(true);
    try {
      await signInWithGoogle();
      // Web: the page is now leaving for Google, so stay busy until it's gone.
      // Phone: on success this screen unmounts; on cancel the button comes back.
      if (Platform.OS !== 'web') setBusy(false);
    } catch (e) {
      setBusy(false);
      showError(
        'Couldn’t sign in',
        e instanceof Error ? e.message : 'Check your connection and try again.',
      );
    }
  };

  return (
    <SafeAreaView style={styles.screen}>
      <View style={styles.fill}>
        <View style={styles.storyArea}>
          <WelcomeStory />
        </View>

        <View style={styles.bottom}>
          <View style={styles.brand}>
            <Wordmark size={40} tracking={-1.6} color={Colors.blush} />
            {/* While Google opens, the mark is the loader: the coin drops in until it's back. */}
            {busy ? <LogoLoader size={44} label="Opening Google" /> : <Logo size={44} />}
          </View>
          <Text variant="meta" style={styles.tagline}>
            All your money, yours and shared.
          </Text>
          <Button
            label="Continue with Google"
            icon="google"
            onPress={continueWithGoogle}
            loading={busy}
            loadingLabel="Opening Google…"
          />
          <Text variant="meta" style={styles.note}>
            Friends see your name and photo, never your email.
          </Text>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.ink },
  fill: { flex: 1 },
  bottom: { padding: Spacing.four, gap: Spacing.three },
  brand: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  tagline: { fontSize: 17, lineHeight: 24, marginBottom: Spacing.three },
  note: { textAlign: 'center', fontSize: 12 },
  storyArea: { flex: 1, paddingHorizontal: Spacing.four },
});
