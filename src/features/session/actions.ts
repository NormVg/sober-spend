import { api } from '@/api/client';
import { queryClient } from '@/lib/query-client';

import { sessionStore, type AuthProvider } from './session';

export async function signIn(provider: AuthProvider, name: string) {
  const session = await api.signIn({ provider, name });
  queryClient.clear();
  sessionStore.set(session);
}

export async function signOut() {
  await api.signOut();
  sessionStore.set(null);
  queryClient.clear();
}
