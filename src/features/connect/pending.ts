import { Platform } from 'react-native';

import { createPersistedValue, usePersistedValue } from '@/lib/kv-store';
import { parseConnectPayload } from '@/lib/qr-payload';

/**
 * A join link opened while signed out (web: someone scanned a QR with their camera).
 * Remembered through Google sign-in, then opened once there's a session.
 */
export const pendingConnect = createPersistedValue<string | null>('connect:pending:v1', null);
export const usePendingConnect = () => usePersistedValue(pendingConnect);

/** Web only: if this page load is a /connect/<code> link, remember the code. */
export function captureConnectLink() {
  if (Platform.OS !== 'web' || typeof window === 'undefined') return;
  const match = window.location.pathname.match(/\/connect\/([^/?#]+)/);
  const code = match?.[1] ? parseConnectPayload(decodeURIComponent(match[1])) : null;
  if (code) pendingConnect.set(code);
}
