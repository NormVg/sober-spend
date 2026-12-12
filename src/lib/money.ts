import { CURRENCIES, type CurrencyCode } from '@/features/settings/currency';

const formatters = new Map<string, Intl.NumberFormat>();

function formatter(code: CurrencyCode, fractions: 0 | 2) {
  const key = `${code}:${fractions}`;
  let f = formatters.get(key);
  if (!f) {
    f = new Intl.NumberFormat(CURRENCIES[code].locale, {
      minimumFractionDigits: fractions,
      maximumFractionDigits: fractions,
    });
    formatters.set(key, f);
  }
  return f;
}

/** Digits only, no symbol. Drops ".00" so ledgers read as clean numerals. */
export function formatDigits(minor: number, code: CurrencyCode): string {
  const abs = Math.abs(minor);
  const fractions = abs % 100 === 0 ? 0 : 2;
  return formatter(code, fractions).format(abs / 100);
}

export function formatMoney(minor: number, code: CurrencyCode): string {
  return `${minor < 0 ? '−' : ''}${CURRENCIES[code].symbol}${formatDigits(minor, code)}`;
}

/** Parses user input like "1,250.5" into minor units. Returns null when it isn't a positive amount. */
export function parseMinor(input: string): number | null {
  const normalized = input.replace(/[^0-9.]/g, '');
  if (!normalized || (normalized.match(/\./g)?.length ?? 0) > 1) return null;
  const value = Number.parseFloat(normalized);
  if (!Number.isFinite(value) || value <= 0) return null;
  return Math.round(value * 100);
}
