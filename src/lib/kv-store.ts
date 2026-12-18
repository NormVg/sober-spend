import Storage from 'expo-sqlite/kv-store';
import type { StateStorage } from 'zustand/middleware';

/**
 * Device storage for the zustand stores in `@/stores`, backed by SQLite. Synchronous, so a
 * persisted store has its saved values on the first render. Server data goes through `@/api`.
 */
export const kvStorage: StateStorage<void> = {
  getItem: (key) => Storage.getItemSync(key),
  setItem: (key, value) => Storage.setItemSync(key, value),
  removeItem: (key) => {
    Storage.removeItemSync(key);
  },
};

/** Reads a JSON value saved under `key`; null when it's missing or unreadable. */
export function readStoredJson(key: string): unknown {
  try {
    const raw = kvStorage.getItem(key);
    return typeof raw === 'string' ? (JSON.parse(raw) as unknown) : null;
  } catch (error) {
    console.warn(`[kv-store] Could not read "${key}".`, error);
    return null;
  }
}
