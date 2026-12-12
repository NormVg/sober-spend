import Storage from 'expo-sqlite/kv-store';
import { useSyncExternalStore } from 'react';

export type PersistedValue<T> = {
  get: () => T;
  set: (next: T) => void;
  subscribe: (listener: () => void) => () => void;
};

/**
 * A small persisted value with subscribe support, backed by SQLite.
 * Use it for device-local state (session, preferences). Server data goes through `@/api`.
 */
export function createPersistedValue<T>(key: string, fallback: T): PersistedValue<T> {
  const listeners = new Set<() => void>();

  let value: T = (() => {
    try {
      const raw = Storage.getItemSync(key);
      return raw === null ? fallback : (JSON.parse(raw) as T);
    } catch (error) {
      console.warn(`[kv-store] Could not read "${key}", using the default.`, error);
      return fallback;
    }
  })();

  const subscribe = (listener: () => void) => {
    listeners.add(listener);
    return () => listeners.delete(listener);
  };

  return {
    get: () => value,
    set(next: T) {
      value = next;
      if (next === null || next === undefined) Storage.removeItemSync(key);
      else Storage.setItemSync(key, JSON.stringify(next));
      listeners.forEach((l) => l());
    },
    subscribe,
  };
}

/**
 * Subscribes a component to a persisted value. Keep this as a named hook: React Compiler
 * cannot tell that a `.use()` method is a hook and will memoize the call, skipping
 * `useSyncExternalStore` on later renders.
 */
export function usePersistedValue<T>(store: PersistedValue<T>): T {
  return useSyncExternalStore(store.subscribe, store.get, store.get);
}
