import { createPersistedValue, usePersistedValue } from '@/lib/kv-store';

export const CURRENCIES = {
  INR: { code: 'INR', symbol: '₹', locale: 'en-IN', label: 'Indian rupee' },
  USD: { code: 'USD', symbol: '$', locale: 'en-US', label: 'US dollar' },
} as const;

export type CurrencyCode = keyof typeof CURRENCIES;

/** One currency for the whole app, chosen by the user on this device. */
export const currencySetting = createPersistedValue<CurrencyCode>('settings:currency:v1', 'INR');

export const useCurrencySetting = () => usePersistedValue(currencySetting);

export const useCurrency = () => CURRENCIES[useCurrencySetting()];
