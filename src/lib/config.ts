import { Platform } from 'react-native';

/**
 * Where the Sober Spend server lives.
 * - Phone builds: `EXPO_PUBLIC_API_URL`, baked in at build time (`.env.local` for development,
 *   `eas.json` → build profile → `env` for EAS builds).
 * - Web: the server that served the page (the web app is hosted at <server>/app), so sign-in
 *   cookies are first-party. `EXPO_PUBLIC_API_URL` is the fallback for `expo start --web`.
 */
function resolve(): string {
  if (Platform.OS === 'web' && typeof window !== 'undefined' && !__DEV__)
    return window.location.origin;
  const url = process.env.EXPO_PUBLIC_API_URL;
  if (!url) throw new Error('EXPO_PUBLIC_API_URL is not set. See README → "Running it".');
  return url;
}

export const API_URL = resolve().replace(/\/+$/, '');
