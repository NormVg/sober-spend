import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { kvStorage } from '@/lib/kv-store';

/** First-time setup, on this device. */
export type OnboardingState = {
  /** Setup was finished, skipped, or not needed (an account that already had a tab). */
  setupDone: boolean;
};

export const ONBOARDING_STORE_KEY = 'store:onboarding:v1';

const valid = (value: unknown): Partial<OnboardingState> =>
  typeof value === 'object' &&
  value !== null &&
  'setupDone' in value &&
  typeof value.setupDone === 'boolean'
    ? { setupDone: value.setupDone }
    : {};

/** Saved under `store:onboarding:v1`. */
export const useOnboardingStore = create<OnboardingState>()(
  persist((): OnboardingState => ({ setupDone: false }), {
    name: ONBOARDING_STORE_KEY,
    version: 1,
    storage: createJSONStorage(() => kvStorage),
    migrate: (persisted) => ({ setupDone: false, ...valid(persisted) }),
    merge: (persisted, current) => ({ ...current, ...valid(persisted) }),
  }),
);
