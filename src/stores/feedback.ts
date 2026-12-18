import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { kvStorage } from '@/lib/kv-store';

/** How the app answers back, on this device. */
export type FeedbackState = {
  /** The small sounds for saved, paid, connected… Off follows the phone's silent switch anyway. */
  sounds: boolean;
};

export const FEEDBACK_STORE_KEY = 'store:feedback:v1';

const valid = (value: unknown): Partial<FeedbackState> =>
  typeof value === 'object' &&
  value !== null &&
  'sounds' in value &&
  typeof value.sounds === 'boolean'
    ? { sounds: value.sounds }
    : {};

/** Saved under `store:feedback:v1`; hydrated before the first render. */
export const useFeedbackStore = create<FeedbackState>()(
  persist((): FeedbackState => ({ sounds: true }), {
    name: FEEDBACK_STORE_KEY,
    version: 1,
    storage: createJSONStorage(() => kvStorage),
    migrate: (persisted) => ({ sounds: true, ...valid(persisted) }),
    merge: (persisted, current) => ({ ...current, ...valid(persisted) }),
  }),
);
