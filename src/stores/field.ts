import type { StoreApi } from 'zustand';

/** One value of a store, read and written outside React (event handlers, module code). */
export type StoreField<T> = {
  get: () => T;
  set: (next: T) => void;
  /** Calls `listener` when this value changes, not on every change to the store. */
  subscribe: (listener: () => void) => () => void;
};

export function storeField<S, K extends keyof S>(store: StoreApi<S>, key: K): StoreField<S[K]> {
  return {
    get: () => store.getState()[key],
    set: (next) => store.setState((state) => ({ ...state, [key]: next })),
    subscribe: (listener) =>
      store.subscribe((state, previous) => {
        if (state[key] !== previous[key]) listener();
      }),
  };
}
