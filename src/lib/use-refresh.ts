import * as Haptics from 'expo-haptics';
import { useState } from 'react';

/**
 * Pull to reload. Holds the spinner for at least a beat so a fast local refetch still reads
 * as "reloaded" rather than a flicker, and ticks a haptic when it lands.
 */
export function useRefresh(refetch: () => Promise<unknown>, minimumMs = 650) {
  const [refreshing, setRefreshing] = useState(false);
  const onRefresh = () => {
    setRefreshing(true);
    Haptics.selectionAsync().catch(() => {});
    const started = Date.now();
    refetch()
      .catch((e: unknown) => console.warn('Refresh failed', e))
      .finally(() => {
        const wait = Math.max(0, minimumMs - (Date.now() - started));
        setTimeout(() => setRefreshing(false), wait);
      });
  };
  return { refreshing, onRefresh };
}
