import {
  BricolageGrotesque_400Regular,
  BricolageGrotesque_500Medium,
  BricolageGrotesque_600SemiBold,
  BricolageGrotesque_700Bold,
  BricolageGrotesque_800ExtraBold,
  useFonts,
} from '@expo-google-fonts/bricolage-grotesque';
import { QueryClientProvider } from '@tanstack/react-query';
import { DarkTheme, router, Stack, ThemeProvider, usePathname } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { Platform, StyleSheet, View } from 'react-native';

import { ToastHost } from '@/components/toast';
import { BootScreen } from '@/components/boot-screen';
import { Colors } from '@/constants/theme';
import { captureConnectLink, pendingConnect, usePendingConnect } from '@/features/connect/pending';
import { useSession } from '@/features/session/session';
import '@/lib/web-setup';
import { queryClient } from '@/lib/query-client';

SplashScreen.preventAutoHideAsync();
captureConnectLink();

export { ErrorBoundary } from 'expo-router';

const navTheme = {
  ...DarkTheme,
  colors: {
    ...DarkTheme.colors,
    background: Colors.ink,
    card: Colors.ink,
    primary: Colors.blush,
    text: Colors.blush,
  },
};

/** Sheets are full-screen pages of our own (same on iOS and Android), sliding up from the bottom. */
const sheet = {
  presentation: 'fullScreenModal',
  animation: 'slide_from_bottom',
  contentStyle: { backgroundColor: Colors.ink },
} as const;

export default function RootLayout() {
  const { session, isPending: sessionPending } = useSession();
  const [fontsLoaded, fontError] = useFonts({
    BricolageGrotesque_400Regular,
    BricolageGrotesque_500Medium,
    BricolageGrotesque_600SemiBold,
    BricolageGrotesque_700Bold,
    BricolageGrotesque_800ExtraBold,
  });
  // Never wait on fonts for ever: after a few seconds the app opens in the fallback face.
  const [fontsTimedOut, setFontsTimedOut] = useState(false);
  useEffect(() => {
    const id = setTimeout(() => setFontsTimedOut(true), 4000);
    return () => clearTimeout(id);
  }, []);
  const ready = (fontsLoaded || !!fontError || fontsTimedOut) && !sessionPending;

  useEffect(() => {
    if (ready) SplashScreen.hideAsync();
  }, [ready]);

  // A join link that arrived before sign-in: open it now that there's a session.
  const pending = usePendingConnect();
  const pathname = usePathname();
  useEffect(() => {
    if (!session || !pending) return;
    pendingConnect.set(null);
    if (!pathname.includes('/connect/'))
      router.push({ pathname: '/connect/[code]', params: { code: pending } });
  }, [session, pending, pathname]);

  // Phones keep the native splash up until ready; the web shows its own boot screen.
  if (!ready) return Platform.OS === 'web' ? <BootScreen /> : null;

  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider value={navTheme}>
        <View style={styles.frame}>
          <StatusBar style="light" />
          <Stack
            screenOptions={{ headerShown: false, contentStyle: { backgroundColor: Colors.ink } }}>
            <Stack.Protected guard={!!session}>
              <Stack.Screen name="(tabs)" />
              <Stack.Screen name="person/[id]" />
              <Stack.Screen name="group/[id]" />
              <Stack.Screen name="expense/[id]" />
              <Stack.Screen name="expense/new" options={sheet} />
              <Stack.Screen name="group/new" options={sheet} />
              <Stack.Screen name="settle" options={sheet} />
              <Stack.Screen name="scan" options={sheet} />
              <Stack.Screen name="qr" options={sheet} />
              <Stack.Screen name="connect/[code]" options={sheet} />
            </Stack.Protected>
            <Stack.Protected guard={!session}>
              <Stack.Screen name="sign-in" />
            </Stack.Protected>
          </Stack>
          <ToastHost />
        </View>
      </ThemeProvider>
    </QueryClientProvider>
  );
}

/**
 * Phones fill the screen. On the web the same app sits in a phone-width column, centred,
 * so it reads like the app rather than a stretched page.
 */
const styles = StyleSheet.create({
  frame:
    Platform.OS === 'web'
      ? {
          flex: 1,
          width: '100%',
          maxWidth: 460,
          alignSelf: 'center',
          backgroundColor: Colors.ink,
          borderLeftWidth: StyleSheet.hairlineWidth,
          borderRightWidth: StyleSheet.hairlineWidth,
          borderColor: Colors.hairline,
          overflow: 'hidden',
        }
      : { flex: 1 },
});
