import {
  BricolageGrotesque_400Regular,
  BricolageGrotesque_500Medium,
  BricolageGrotesque_600SemiBold,
  BricolageGrotesque_700Bold,
  BricolageGrotesque_800ExtraBold,
  useFonts,
} from '@expo-google-fonts/bricolage-grotesque';
import { QueryClientProvider } from '@tanstack/react-query';
import { DarkTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';

import { ToastHost } from '@/components/toast';
import { Colors } from '@/constants/theme';
import { useSession } from '@/features/session/session';
import { queryClient } from '@/lib/query-client';

SplashScreen.preventAutoHideAsync();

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
  const ready = (fontsLoaded || !!fontError) && !sessionPending;

  useEffect(() => {
    if (ready) SplashScreen.hideAsync();
  }, [ready]);

  if (!ready) return null;

  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider value={navTheme}>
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
      </ThemeProvider>
    </QueryClientProvider>
  );
}
