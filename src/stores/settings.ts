import { Platform } from 'react-native';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { UPI_APPS, type UpiAppId } from '@/domain/upi';
import { type CurrencyCode, isCurrencyCode } from '@/features/settings/currencies';
import { kvStorage, readStoredJson } from '@/lib/kv-store';

/** An installed Android UPI app chosen to receive the payment QR image directly. */
export type UpiAppPackageRef = { packageName: string; label: string };

/** Preferences kept on this device. Never server data: that lives in React Query. */
export type Settings = {
  /** One currency for the whole app. */
  currency: CurrencyCode;
  /** Which app a scanned payment opens in. */
  upiApp: UpiAppId;
  /** Android: the installed UPI app the payment QR image is sent to. */
  upiAppPackage: UpiAppPackageRef | null;
  /** The group you last added an expense to, offered first next time. */
  lastGroupId: string | null;
};

export const SETTINGS_STORE_KEY = 'store:settings:v1';

/** Where each setting lived before the store (one key per value). Read when the store is new. */
export const LEGACY_SETTINGS_KEYS = {
  currency: 'settings:currency:v1',
  upiApp: 'settings:upi-app:v1',
  upiAppPackage: 'settings:upi-app-package:v1',
  lastGroupId: 'expense:last-group:v1',
} as const satisfies Record<keyof Settings, string>;

const isUpiAppId = (value: unknown): value is UpiAppId => UPI_APPS.some((app) => app.id === value);

const isPackageRef = (value: unknown): value is UpiAppPackageRef =>
  typeof value === 'object' &&
  value !== null &&
  'packageName' in value &&
  typeof value.packageName === 'string' &&
  'label' in value &&
  typeof value.label === 'string';

const isGroupId = (value: unknown): value is string => typeof value === 'string' && value !== '';

/** Keeps only the values that are valid, so a bad stored value falls back instead of crashing. */
function validSettings(value: unknown): Partial<Settings> {
  if (typeof value !== 'object' || value === null) return {};
  const v = value as Record<string, unknown>;
  const out: Partial<Settings> = {};
  if (isCurrencyCode(v.currency)) out.currency = v.currency;
  if (isUpiAppId(v.upiApp)) out.upiApp = v.upiApp;
  if (v.upiAppPackage === null || isPackageRef(v.upiAppPackage))
    out.upiAppPackage = v.upiAppPackage;
  if (v.lastGroupId === null || isGroupId(v.lastGroupId)) out.lastGroupId = v.lastGroupId;
  return out;
}

/**
 * The starting values: whatever the old per-value keys hold, else the defaults. Android's
 * `upi://` brings up the system chooser, so `any` is the default there; iOS hands `upi://` to
 * one app that claimed it (WhatsApp, on many phones), so the default there is Google Pay.
 */
function initialSettings(): Settings {
  const currency = readStoredJson(LEGACY_SETTINGS_KEYS.currency);
  const upiApp = readStoredJson(LEGACY_SETTINGS_KEYS.upiApp);
  const upiAppPackage = readStoredJson(LEGACY_SETTINGS_KEYS.upiAppPackage);
  const lastGroupId = readStoredJson(LEGACY_SETTINGS_KEYS.lastGroupId);
  return {
    currency: isCurrencyCode(currency) ? currency : 'INR',
    upiApp: isUpiAppId(upiApp) ? upiApp : Platform.OS === 'ios' ? 'gpay' : 'any',
    upiAppPackage: isPackageRef(upiAppPackage) ? upiAppPackage : null,
    lastGroupId: isGroupId(lastGroupId) ? lastGroupId : null,
  };
}

/**
 * Device preferences, saved under `store:settings:v1`. Storage is synchronous, so the store
 * is hydrated before the first render and nothing shows a default first.
 *
 * Changing the shape: bump `version` and turn the old shape into the new one in `migrate`.
 */
export const useSettingsStore = create<Settings>()(
  persist(() => initialSettings(), {
    name: SETTINGS_STORE_KEY,
    version: 1,
    storage: createJSONStorage(() => kvStorage),
    migrate: (persisted) => ({ ...initialSettings(), ...validSettings(persisted) }),
    merge: (persisted, current) => ({ ...current, ...validSettings(persisted) }),
  }),
);

// First launch with the store: save what came over from the old keys under the new one.
if (kvStorage.getItem(SETTINGS_STORE_KEY) === null) useSettingsStore.setState({});
