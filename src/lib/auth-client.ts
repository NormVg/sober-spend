import { expoClient } from '@better-auth/expo/client';
import { createAuthClient } from 'better-auth/react';
import * as SecureStore from 'expo-secure-store';

import { API_URL } from './config';

/**
 * Better Auth on the device. The session cookie lives in the Keychain / Keystore
 * (expo-secure-store), and the cached session lets the app open signed-in offline.
 */
export const authClient = createAuthClient({
  baseURL: API_URL,
  plugins: [
    expoClient({
      scheme: 'soberspend',
      storagePrefix: 'soberspend',
      storage: SecureStore,
    }),
  ],
});
