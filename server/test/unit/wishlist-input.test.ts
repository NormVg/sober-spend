import { describe, expect, it, vi } from 'vitest';

import { WishChanges, WishInput } from '../../server/lib/wishlist';

// The schemas are checked before anything touches the database, so the database is a stub.
vi.mock('../../server/db/client', () => ({ db: {}, sql: {} }));

/** The message the app would show for this input, or null when it is accepted. */
function messageFor(schema: typeof WishInput | typeof WishChanges, input: unknown) {
  const result = schema.safeParse(input);
  return result.success ? null : (result.error.issues[0]?.message ?? '');
}

describe('wishlist input', () => {
  it('needs only a name, tidied; price and link default to none', () => {
    expect(WishInput.parse({ name: '  AirPods ' })).toEqual({
      name: 'AirPods',
      priceMinor: null,
      link: null,
    });
  });

  it('takes a price and a web link', () => {
    expect(
      WishInput.parse({ name: 'Lamp', priceMinor: 180000, link: ' https://ikea.com/in/lamp ' }),
    ).toEqual({ name: 'Lamp', priceMinor: 180000, link: 'https://ikea.com/in/lamp' });
  });

  it('treats an empty link as none', () => {
    expect(WishInput.parse({ name: 'Lamp', link: '  ' }).link).toBeNull();
  });

  it.each([
    [{}, 'Name what you want.'],
    [{ name: '   ' }, 'Name what you want.'],
    [{ name: 'x'.repeat(81) }, 'Keep the name under 80 characters.'],
    [{ name: 'Lamp', priceMinor: 0 }, 'Enter a price above zero, or leave it empty.'],
    [{ name: 'Lamp', priceMinor: -100 }, 'Enter a price above zero, or leave it empty.'],
    [{ name: 'Lamp', priceMinor: 10.5 }, 'Prices are whole paise/cents.'],
    [{ name: 'Lamp', priceMinor: 1_000_000_001 }, 'That price is too large.'],
    [{ name: 'Lamp', priceMinor: '100' }, 'Enter a price above zero, or leave it empty.'],
    [
      { name: 'Lamp', link: 'javascript:alert(1)' },
      'Enter a web address that starts with https://',
    ],
    [
      { name: 'Lamp', link: 'ftp://files.example.com/a' },
      'Enter a web address that starts with https://',
    ],
    [{ name: 'Lamp', link: 'ikea.com/lamp' }, 'Enter a web address that starts with https://'],
    [
      { name: 'Lamp', link: `https://a.com/${'x'.repeat(500)}` },
      'Keep the link under 500 characters.',
    ],
  ])('refuses %j: “%s”', (input, message) => {
    expect(messageFor(WishInput, input)).toBe(message);
  });

  it('changes any one field alone, and refuses an empty change', () => {
    expect(WishChanges.parse({ priceMinor: null })).toEqual({ priceMinor: null });
    expect(WishChanges.parse({ link: '' })).toEqual({ link: null });
    expect(messageFor(WishChanges, {})).toBe('No changes to save.');
    expect(messageFor(WishChanges, { name: '' })).toBe('Name what you want.');
  });
});
