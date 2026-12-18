/**
 * Subscriptions: what renews, and when. Pure date math on local calendar dates (`YYYY-MM-DD`),
 * so the app, the web and the server count the same days whatever their time zone.
 *
 * A subscription keeps the day of the month it renews on (`anchorDay`). Each renewal is that
 * day in the next period, or the month's last day when the month is shorter: 31 Jan → 28 Feb
 * → 31 Mar, never drifting to the 28th for good. Yearly ones do the same across a leap year.
 */
import type { Every, Subscription } from './types';

/** A local calendar date, `YYYY-MM-DD`. */
export type Day = string;

const DAY = /^(\d{4})-(\d{2})-(\d{2})$/;

/** The year, month (1–12) and day of a `YYYY-MM-DD`; null when it isn't a real date. */
export function parseDay(day: string): { y: number; m: number; d: number } | null {
  const match = DAY.exec(day);
  if (!match) return null;
  const y = Number(match[1]);
  const m = Number(match[2]);
  const d = Number(match[3]);
  if (m < 1 || m > 12 || d < 1 || d > daysInMonth(y, m)) return null;
  return { y, m, d };
}

export function isDay(value: string): boolean {
  return parseDay(value) !== null;
}

/** Days in a month (1–12) of a year, leap years included. */
export function daysInMonth(y: number, m: number): number {
  return new Date(Date.UTC(y, m, 0)).getUTCDate();
}

function format(y: number, m: number, d: number): Day {
  return `${String(y).padStart(4, '0')}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
}

/** The local calendar date of a moment, on this device's clock. */
export function dayOf(date: Date): Day {
  return format(date.getFullYear(), date.getMonth() + 1, date.getDate());
}

/** `day` moved by whole days. */
export function addDays(day: Day, days: number): Day {
  const p = parseDay(day);
  if (!p) return day;
  const at = new Date(Date.UTC(p.y, p.m - 1, p.d + days));
  return format(at.getUTCFullYear(), at.getUTCMonth() + 1, at.getUTCDate());
}

/** Whole days from `from` to `to` (negative when `to` is earlier). */
export function daysBetween(from: Day, to: Day): number {
  const a = parseDay(from);
  const b = parseDay(to);
  if (!a || !b) return 0;
  return Math.round((Date.UTC(b.y, b.m - 1, b.d) - Date.UTC(a.y, a.m - 1, a.d)) / 86_400_000);
}

/** The renewal after `day`: one period on, on `anchorDay`, or the month's last day. */
export function nextRenewal(day: Day, every: Every, anchorDay: number): Day {
  const p = parseDay(day);
  if (!p) return day;
  const months = every === 'year' ? 12 : 1;
  const index = p.y * 12 + (p.m - 1) + months;
  const y = Math.floor(index / 12);
  const m = (index % 12) + 1;
  const anchor = Math.min(31, Math.max(1, Math.round(anchorDay)));
  return format(y, m, Math.min(anchor, daysInMonth(y, m)));
}

/** The first renewal for something that starts today: one period from now, on today's day. */
export function firstRenewal(today: Day, every: Every): Day {
  return nextRenewal(today, every, parseDay(today)?.d ?? 1);
}

type Renews = Pick<Subscription, 'nextOn' | 'every' | 'anchorDay' | 'paused'>;

/** The renewal waiting to be recorded by `today` (its date), or null when none is due. */
export function dueOn(sub: Renews, today: Day): Day | null {
  return !sub.paused && sub.nextOn <= today ? sub.nextOn : null;
}

/**
 * Every renewal that came and went by `today` without being recorded, oldest first: what a
 * catch-up records. At most `cap`, so a subscription left for years doesn't flood the tab.
 * Paused ones have none.
 */
export function missedRenewals(sub: Renews, today: Day, cap = 12): Day[] {
  const out: Day[] = [];
  if (sub.paused) return out;
  let on = sub.nextOn;
  while (on <= today && out.length < cap) {
    out.push(on);
    const next = nextRenewal(on, sub.every, sub.anchorDay);
    if (next <= on) break;
    on = next;
  }
  return out;
}

/** What subscriptions cost a month: yearly ones spread over twelve, paused ones left out. */
export function monthlyCost(
  subs: readonly Pick<Subscription, 'amountMinor' | 'every' | 'paused'>[],
): number {
  let monthly = 0;
  let yearly = 0;
  for (const s of subs) {
    if (s.paused) continue;
    if (s.every === 'year') yearly += s.amountMinor;
    else monthly += s.amountMinor;
  }
  return monthly + Math.round(yearly / 12);
}

/** What subscriptions cost a year: monthly ones twelve times, paused ones left out. */
export function yearlyCost(
  subs: readonly Pick<Subscription, 'amountMinor' | 'every' | 'paused'>[],
): number {
  return subs
    .filter((s) => !s.paused)
    .reduce((sum, s) => sum + (s.every === 'year' ? s.amountMinor : s.amountMinor * 12), 0);
}

/** One subscription's cost a month (a yearly one spread over twelve). */
export function perMonth(sub: Pick<Subscription, 'amountMinor' | 'every'>): number {
  return sub.every === 'year' ? Math.round(sub.amountMinor / 12) : sub.amountMinor;
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** "3 Jan", with the year when it isn't `today`'s. */
export function shortDay(day: Day, today?: Day): string {
  const p = parseDay(day);
  if (!p) return day;
  const sameYear = !today || today.slice(0, 4) === day.slice(0, 4);
  return `${p.d} ${MONTHS[p.m - 1]}${sameYear ? '' : ` ${p.y}`}`;
}

/** When it renews, in words: "renews 3 Jan", "renewed today", "renewed 3 days ago". */
export function renewalWords(nextOn: Day, today: Day): string {
  const days = daysBetween(today, nextOn);
  if (days > 0) return days === 1 ? 'renews tomorrow' : `renews ${shortDay(nextOn, today)}`;
  if (days === 0) return 'renewed today';
  if (days === -1) return 'renewed yesterday';
  return `renewed ${-days} days ago`;
}

/** "monthly" or "yearly". */
export function everyWord(every: Every): string {
  return every === 'year' ? 'yearly' : 'monthly';
}

/** "Ask me first" subscriptions waiting on you today, oldest first. */
export function dueToConfirm(subs: readonly Subscription[], today: Day): Subscription[] {
  return subs
    .filter((s) => !s.auto && dueOn(s, today) !== null)
    .sort((a, b) => a.nextOn.localeCompare(b.nextOn) || a.name.localeCompare(b.name));
}
