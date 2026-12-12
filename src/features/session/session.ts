import type { UserId } from '@/domain/types';
import { createPersistedValue, usePersistedValue } from '@/lib/kv-store';

export type AuthProvider = 'apple' | 'google';

export type Session = { userId: UserId; provider: AuthProvider; token: string };

/** The signed-in session on this device. `null` when signed out. */
export const sessionStore = createPersistedValue<Session | null>('session:v1', null);

export const useSession = () => usePersistedValue(sessionStore);
