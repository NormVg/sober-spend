export const CURRENCIES = {
  INR: { code: 'INR', symbol: '₹', locale: 'en-IN', label: 'Indian rupee' },
  USD: { code: 'USD', symbol: '$', locale: 'en-US', label: 'US dollar' },
} as const;

export type CurrencyCode = keyof typeof CURRENCIES;

export const isCurrencyCode = (value: unknown): value is CurrencyCode =>
  typeof value === 'string' && Object.keys(CURRENCIES).includes(value);
