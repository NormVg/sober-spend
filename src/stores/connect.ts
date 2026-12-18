import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { kvStorage, readStoredJson } from '@/lib/kv-store';

export type ConnectState = {
  /**
   * A join code opened while signed out (web: someone scanned a QR with their camera).
   * Kept through Google sign-in, then opened once there's a session.
   */
  pending: string | null;
};

export const CONNECT_STORE_KEY = 'store:connect:v1';
export const LEGACY_PENDING_CONNECT_KEY = 'connect:pending:v1';

const validPending = (value: unknown): string | null =>
  typeof value === 'string' && value !== '' ? value : null;

const pendingOf = (value: unknown): Partial<ConnectState> =>
  typeof value === 'object' && value !== null && 'pending' in value
    ? { pending: validPending(value.pending) }
    : {};

/** Device-only connect state, saved under `store:connect:v1`; hydrated before the first render. */
export const useConnectStore = create<ConnectState>()(
  persist(() => ({ pending: validPending(readStoredJson(LEGACY_PENDING_CONNECT_KEY)) }), {
    name: CONNECT_STORE_KEY,
    version: 1,
    storage: createJSONStorage(() => kvStorage),
    migrate: (persisted) => ({ pending: null, ...pendingOf(persisted) }),
    merge: (persisted, current) => ({ ...current, ...pendingOf(persisted) }),
  }),
);

// First launch with the store: save what came over from the old key under the new one.
if (kvStorage.getItem(CONNECT_STORE_KEY) === null) useConnectStore.setState({});
