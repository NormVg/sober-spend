import type { StateStorage } from 'zustand/middleware';

/** Web: the same storage, kept in localStorage (expo-sqlite needs special headers on web). */
const local = () => (typeof window === 'undefined' ? null : window.localStorage);

export const kvStorage: StateStorage<void> = {
  getItem: (key) => local()?.getItem(key) ?? null,
  setItem: (key, value) => {
    try {
      local()?.setItem(key, value);
    } catch (error) {
      console.warn(`[kv-store] Could not save "${key}".`, error);
    }
  },
  removeItem: (key) => local()?.removeItem(key),
};

export function readStoredJson(key: string): unknown {
  try {
    const raw = kvStorage.getItem(key);
    return typeof raw === 'string' ? (JSON.parse(raw) as unknown) : null;
  } catch (error) {
    console.warn(`[kv-store] Could not read "${key}".`, error);
    return null;
  }
}
