import { Platform } from 'react-native';

import { api } from '@/api/client';
import { authClient } from '@/lib/auth-client';
import { queryClient } from '@/lib/query-client';

/**
 * Opens Google in the system browser. Resolves once the app has a session; a cancelled
 * sign-in resolves without one (the sign-in screen stays put).
 */
export async function signInWithGoogle() {
  const { error } = await authClient.signIn.social({
    provider: 'google',
    // Native: back into the app (soberspend://). Web: the full-page redirect lands on /app.
    callbackURL: Platform.OS === 'web' ? '/app/' : '/',
  });
  if (error) throw new Error(error.message || 'Couldn’t sign in with Google. Try again.');
  queryClient.clear();
}

/** Deletes the account on the server, then clears this device. */
export async function deleteAccount() {
  await api.deleteAccount();
  // The server already ended every session; this clears the one stored on the phone.
  await authClient.signOut().catch(() => undefined);
  queryClient.clear();
}

/** Ends the session on the server and on this phone. Throws, in words, if it couldn't. */
export async function signOut() {
  const { error } = await authClient.signOut();
  if (error) throw new Error(error.message || 'Check your connection and try again.');
  queryClient.clear();
}
