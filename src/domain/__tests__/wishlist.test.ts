import { fitsBudget, normalizeLink, wantedFor, wishlistTotals } from '../wishlist';

/** Local time, so the calendar-day count is the one a person would make. */
const at = (y: number, m: number, d: number, h = 12) => new Date(y, m - 1, d, h);

describe('wantedFor', () => {
  const now = at(2026, 12, 19, 9);

  it('says “added today” on the day it was added', () => {
    expect(wantedFor(at(2026, 12, 19, 0), now)).toBe('added today');
    expect(wantedFor(at(2026, 12, 19, 8).toISOString(), now)).toBe('added today');
  });

  it('counts calendar days, not 24-hour stretches', () => {
    // Added at 23:00 yesterday, ten hours ago: that was yesterday.
    expect(wantedFor(at(2026, 12, 18, 23), now)).toBe('wanted for 1 day');
  });

  it.each([
    [2, 'wanted for 2 days'],
    [12, 'wanted for 12 days'],
    [20, 'wanted for 20 days'],
    [21, 'wanted for 3 weeks'],
    [27, 'wanted for 3 weeks'],
    [28, 'wanted for 4 weeks'],
    [59, 'wanted for 8 weeks'],
    [60, 'wanted for 2 months'],
    [89, 'wanted for 2 months'],
    [90, 'wanted for 3 months'],
    [400, 'wanted for 13 months'],
  ])('after %d days: “%s”', (days, words) => {
    const added = new Date(now);
    added.setDate(now.getDate() - days);
    expect(wantedFor(added, now)).toBe(words);
  });

  it('treats a time in the future (a clock out of step) as today', () => {
    expect(wantedFor(at(2026, 12, 21), now)).toBe('added today');
  });
});

describe('fitsBudget', () => {
  it('fits when the price is no more than what’s left', () => {
    expect(fitsBudget(500000, 500000)).toEqual({ fits: true });
    expect(fitsBudget(100, 500000)).toEqual({ fits: true });
  });

  it('says how much more it costs than what’s left', () => {
    expect(fitsBudget(710000, 500000)).toEqual({ fits: false, shortMinor: 210000 });
  });

  it('counts the whole price as short when the budget is already spent or over', () => {
    expect(fitsBudget(300000, 0)).toEqual({ fits: false, shortMinor: 300000 });
    expect(fitsBudget(300000, -120000)).toEqual({ fits: false, shortMinor: 300000 });
  });

  it('has nothing to say without a price or without a budget', () => {
    expect(fitsBudget(null, 500000)).toBeNull();
    expect(fitsBudget(300000, null)).toBeNull();
  });
});

describe('wishlistTotals', () => {
  it('adds up the priced things and counts all of them', () => {
    expect(
      wishlistTotals([{ priceMinor: 2_499_900 }, { priceMinor: null }, { priceMinor: 1_700_100 }]),
    ).toEqual({ count: 3, priced: 2, totalMinor: 4_200_000 });
  });

  it('is zero for an empty list', () => {
    expect(wishlistTotals([])).toEqual({ count: 0, priced: 0, totalMinor: 0 });
  });
});

describe('normalizeLink', () => {
  it('keeps a full address as it is, trimmed', () => {
    expect(normalizeLink('  https://www.apple.com/in/airpods/ ')).toBe(
      'https://www.apple.com/in/airpods/',
    );
    expect(normalizeLink('http://example.com')).toBe('http://example.com');
  });

  it('adds https:// to an address pasted without one', () => {
    expect(normalizeLink('amazon.in/dp/B0D1XD1ZV3')).toBe('https://amazon.in/dp/B0D1XD1ZV3');
  });

  it('is null when empty', () => {
    expect(normalizeLink('   ')).toBeNull();
  });
});
