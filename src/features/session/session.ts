import type { UserId } from '@/domain/types';
import { authClient } from '@/lib/auth-client';

export type Session = { userId: UserId };

/** The signed-in session, from Better Auth (cached in SecureStore, so it's ready at launch). */
export function useSession(): { session: Session | null; isPending: boolean } {
  const { data, isPending } = authClient.useSession();
  return { session: data ? { userId: data.user.id } : null, isPending };
}
