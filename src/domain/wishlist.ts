/**
 * The wishlist: things you want to buy later, private to you. Pure helpers shared by the app,
 * the web app and the server. Money is integer minor units.
 */

export type WishlistItem = {
  id: string;
  name: string;
  /** What it costs, in minor units, when you know. */
  priceMinor: number | null;
  /** Where to buy it: an http(s) address. */
  link: string | null;
  createdAt: string;
};

/** The most things one wishlist holds. */
export const MAX_WISHLIST_ITEMS = 100;
export const MAX_WISH_NAME = 80;
export const MAX_WISH_LINK = 500;

const DAY_MS = 24 * 60 * 60 * 1000;

/** Whole calendar days from `from` to `to`, in local time (a daylight-saving day still counts as one). */
function calendarDays(from: Date, to: Date): number {
  const start = new Date(from.getFullYear(), from.getMonth(), from.getDate());
  const end = new Date(to.getFullYear(), to.getMonth(), to.getDate());
  return Math.round((end.getTime() - start.getTime()) / DAY_MS);
}

/**
 * How long you've wanted it: "added today", "wanted for 1 day", "wanted for 12 days", then
 * weeks from 21 days ("wanted for 3 weeks") and months from 60 ("wanted for 2 months").
 */
export function wantedFor(createdAt: string | Date, now: Date): string {
  const days = calendarDays(new Date(createdAt), now);
  if (days <= 0) return 'added today';
  if (days < 21) return `wanted for ${days} ${days === 1 ? 'day' : 'days'}`;
  if (days < 60) return `wanted for ${Math.floor(days / 7)} weeks`;
  const months = Math.floor(days / 30);
  return `wanted for ${months} months`;
}

/** Whether a price fits what's left of this month's budget, and if not, by how much. */
export type BudgetFit = { fits: true } | { fits: false; shortMinor: number };

/**
 * Null when there's nothing to say: no price, or no budget (`leftMinor` null). Over budget,
 * nothing is left, so the whole price is the shortfall.
 */
export function fitsBudget(priceMinor: number | null, leftMinor: number | null): BudgetFit | null {
  if (priceMinor === null || priceMinor <= 0 || leftMinor === null) return null;
  const left = Math.max(0, leftMinor);
  return priceMinor <= left ? { fits: true } : { fits: false, shortMinor: priceMinor - left };
}

/** How many things, and what the priced ones add up to. */
export function wishlistTotals(items: Pick<WishlistItem, 'priceMinor'>[]) {
  let totalMinor = 0;
  let priced = 0;
  for (const item of items)
    if (item.priceMinor !== null) {
      totalMinor += item.priceMinor;
      priced += 1;
    }
  return { count: items.length, priced, totalMinor };
}

/**
 * A pasted link, ready to save: trimmed, and given `https://` when it came without a scheme
 * ("amazon.in/dp/…"). Empty is null. Whether it is a valid address is the server's to say.
 */
export function normalizeLink(input: string): string | null {
  const text = input.trim();
  if (!text) return null;
  return /^[a-z][a-z0-9+.-]*:\/\//i.test(text) ? text : `https://${text}`;
}
