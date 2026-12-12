import { useSyncExternalStore } from 'react';

import type { PersistedValue } from './kv-store';

export type { PersistedValue } from './kv-store';

/** Web: the same persisted values, kept in localStorage (expo-sqlite needs special headers on web). */
export function createPersistedValue<T>(key: string, fallback: T): PersistedValue<T> {
  const listeners = new Set<() => void>();
  const storage = typeof window === 'undefined' ? null : window.localStorage;

  let value: T = (() => {
    try {
      const raw = storage?.getItem(key) ?? null;
      return raw === null ? fallback : (JSON.parse(raw) as T);
    } catch (error) {
      console.warn(`[kv-store] Could not read "${key}", using the default.`, error);
      return fallback;
    }
  })();

  return {
    get: () => value,
    set(next: T) {
      value = next;
      try {
        if (next === null || next === undefined) storage?.removeItem(key);
        else storage?.setItem(key, JSON.stringify(next));
      } catch (error) {
        console.warn(`[kv-store] Could not save "${key}".`, error);
      }
      listeners.forEach((l) => l());
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}

export function usePersistedValue<T>(store: PersistedValue<T>): T {
  return useSyncExternalStore(store.subscribe, store.get, store.get);
}
