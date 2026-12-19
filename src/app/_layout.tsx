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

import { DialogHost } from '@/components/dialog';
import { ToastHost } from '@/components/toast';
import { BootScreen } from '@/components/boot-screen';
import { SplashIntro } from '@/components/splash-intro';
import { DesktopShell, NarrowColumn, SheetDialog } from '@/components/desktop-shell';
import { Colors } from '@/constants/theme';
import { captureConnectLink, pendingConnect, usePendingConnect } from '@/features/connect/pending';
import { useSession } from '@/features/session/session';
import '@/lib/web-setup';
import { queryClient } from '@/lib/query-client';
import { useDesktop } from '@/lib/use-desktop';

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

/** Desktop web: sheets open as a dialog over the page instead of covering the window. */
const dialog = {
  presentation: 'transparentModal',
  animation: 'fade',
  contentStyle: { backgroundColor: 'transparent' },
} as const;

export default function RootLayout() {
  const desktop = useDesktop();
  const sheetOptions = desktop ? dialog : sheet;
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
  const fontsReady = fontsLoaded || !!fontError || fontsTimedOut;
  const ready = fontsReady && !sessionPending;
  // Phones: the animated splash takes over from the native one (once the fonts are in, so its
  // wordmark is drawn in Bricolage) and plays while the session is checked. The web hides the
  // native splash when ready and shows its own boot screen until then.
  const [introDone, setIntroDone] = useState(Platform.OS === 'web');

  useEffect(() => {
    if (ready && Platform.OS === 'web') SplashScreen.hideAsync();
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

  const app = (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider value={navTheme}>
        <View style={desktop ? styles.full : styles.frame}>
          <StatusBar style="light" />
          <Stack
            screenOptions={{ headerShown: false, contentStyle: { backgroundColor: Colors.ink } }}
            // Desktop web: pages get the sidebar shell, sheets a dialog, sign-in a phone column.
            screenLayout={
              desktop
                ? ({ children, route, options }) =>
                    options.presentation === 'transparentModal' ? (
                      <SheetDialog>{children}</SheetDialog>
                    ) : route.name === 'sign-in' ? (
                      <NarrowColumn>{children}</NarrowColumn>
                    ) : (
                      <DesktopShell>{children}</DesktopShell>
                    )
                : undefined
            }>
            <Stack.Protected guard={!!session}>
              <Stack.Screen name="(tabs)" />
              <Stack.Screen name="person/[id]" />
              <Stack.Screen name="settings" />
              <Stack.Screen name="help" />
              <Stack.Screen name="about" />
              <Stack.Screen name="ai" />
              <Stack.Screen name="setup" options={{ ...sheetOptions, gestureEnabled: false }} />
              <Stack.Screen name="group/[id]" />
              <Stack.Screen name="notifications" />
              <Stack.Screen name="subscriptions" />
              <Stack.Screen name="expense/[id]" />
              <Stack.Screen name="expense/new" options={sheetOptions} />
              <Stack.Screen name="payment-app" options={sheetOptions} />
              <Stack.Screen name="group/new" options={sheetOptions} />
              <Stack.Screen name="group/add" options={sheetOptions} />
              <Stack.Screen name="settle" options={sheetOptions} />
              <Stack.Screen name="scan" options={sheetOptions} />
              <Stack.Screen name="qr" options={sheetOptions} />
              <Stack.Screen name="profile" options={sheetOptions} />
              <Stack.Screen name="insights" options={sheetOptions} />
              <Stack.Screen name="expenses" options={sheetOptions} />
              <Stack.Screen name="connect/[code]" options={sheetOptions} />
              <Stack.Screen name="wishlist" />
              <Stack.Screen name="wishlist/[id]" options={sheetOptions} />
              <Stack.Screen name="wishlist/bought" options={sheetOptions} />
              <Stack.Screen name="subscription/[id]" options={sheetOptions} />
            </Stack.Protected>
            <Stack.Protected guard={!session}>
              <Stack.Screen name="sign-in" />
            </Stack.Protected>
          </Stack>
          <ToastHost />
          <DialogHost />
        </View>
      </ThemeProvider>
    </QueryClientProvider>
  );

  if (Platform.OS === 'web') return ready ? app : <BootScreen />;
  if (!fontsReady) return null; // the native splash is still up
  return (
    <View style={styles.full}>
      {ready ? app : null}
      {introDone ? null : <SplashIntro ready={ready} onDone={() => setIntroDone(true)} />}
    </View>
  );
}

/**
 * Phones fill the screen. On the web the same app sits in a phone-width column, centred,
 * so it reads like the app rather than a stretched page.
 */
const styles = StyleSheet.create({
  full: { flex: 1, backgroundColor: Colors.ink },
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
