/**
 * The web app's ledger helpers. The rules (splits, balances, who owes whom) come from the
 * phone app's tested domain code (`#domain`); only how things are shown lives here.
 */
import type { Category, Expense, Ledger, Settlement, UserId } from '#domain/types';
import { firstName, impactOf } from '#domain/views';
import { cardCode } from '#domain/upi';

export { CATEGORIES, expenseName } from '#domain/types';
export type {
  Category,
  ConnectPreview,
  Expense,
  Group,
  GroupId,
  JoinRequest,
  Ledger,
  Settlement,
  Split,
  User,
  UserId,
} from '#domain/types';
export { pairBalance, shareOf, splitWithFixed, spentBy, monthRange } from '#domain/balances';
export { evaluateAmount, isSum } from '#domain/amount';
export type { SplitResult } from '#domain/balances';
export {
  firstName,
  groupSummary,
  impactOf,
  peopleBalances,
  sharedExpenses,
  totals,
} from '#domain/views';
export type { PersonBalance } from '#domain/views';
export { canChangeJoinSetting, peopleLine, previewWords, successWords } from '#domain/joining';
export { moneyGivenShape } from '#domain/views';
export type { Every, Subscription } from '#domain/types';
export {
  dayOf,
  dueToConfirm,
  everyWord,
  firstRenewal,
  monthlyCost,
  parseDay,
  perMonth,
  renewalWords,
  shortDay,
  yearlyCost,
} from '#domain/subscriptions';

export const CURRENCIES = {
  INR: { code: 'INR', symbol: '₹', locale: 'en-IN', label: 'Indian rupee' },
  USD: { code: 'USD', symbol: '$', locale: 'en-US', label: 'US dollar' },
} as const;
export type CurrencyCode = keyof typeof CURRENCIES;

const formatters = new Map<string, Intl.NumberFormat>();
/** Digits only, no symbol. Drops ".00" so ledgers read as clean numerals. */
export function formatDigits(minor: number, code: CurrencyCode): string {
  const abs = Math.abs(minor);
  const fractions = abs % 100 === 0 ? 0 : 2;
  const key = `${code}:${fractions}`;
  let f = formatters.get(key);
  if (!f) {
    f = new Intl.NumberFormat(CURRENCIES[code].locale, {
      minimumFractionDigits: fractions,
      maximumFractionDigits: fractions,
    });
    formatters.set(key, f);
  }
  return f.format(abs / 100);
}
export function formatMoney(minor: number, code: CurrencyCode): string {
  return `${minor < 0 ? '−' : ''}${CURRENCIES[code].symbol}${formatDigits(minor, code)}`;
}
/** "1,250.5" → 125050. Null when it isn't a positive amount with at most two decimals. */
export function parseMinor(input: string): number | null {
  const normalized = input.replace(/[^0-9.]/g, '');
  if (!normalized || (normalized.match(/\./g)?.length ?? 0) > 1) return null;
  if (/\.\d{3,}$/.test(normalized)) return null;
  const value = Number.parseFloat(normalized);
  if (!Number.isFinite(value) || value <= 0) return null;
  return Math.round(value * 100);
}

/** Each kind of expense has a color tag and an icon, the same as in the phone app. */
export const CATEGORY_META: Record<Category, { label: string; color: string; icon: IconName }> = {
  food: { label: 'Food', color: '#FFB36B', icon: 'food' },
  travel: { label: 'Travel', color: '#7FB2FF', icon: 'travel' },
  stay: { label: 'Stay', color: '#B9A0FF', icon: 'stay' },
  fun: { label: 'Fun', color: '#FF8FC8', icon: 'fun' },
  bills: { label: 'Bills', color: '#F2D46B', icon: 'bills' },
  shopping: { label: 'Shopping', color: '#6FD8E6', icon: 'shopping' },
  other: { label: 'Other', color: '#B6A6AD', icon: 'other' },
};

const PERSON_COLORS = ['#FFB36B', '#7FB2FF', '#B9A0FF', '#FF8FC8', '#6FD8E6', '#F2D46B', '#8BE3B4'];
/** A steady color per name, so people are recognisable across pages. */
export function personColor(name: string) {
  let hash = 0;
  for (const ch of name) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
  return PERSON_COLORS[hash % PERSON_COLORS.length]!;
}

export type Tone = 'owed' | 'owe' | 'settled' | 'muted' | 'faint';
/** Words and tone for a balance from my side. Positive: they owe me. */
export function balanceWords(minor: number): { phrase: string; tone: Tone } {
  if (minor > 0) return { phrase: 'owes you', tone: 'owed' };
  if (minor < 0) return { phrase: 'you owe', tone: 'owe' };
  return { phrase: 'settled up', tone: 'settled' };
}
/** Same idea for my position in a group. Positive: the group owes me. */
export function groupWords(minor: number): { phrase: string; tone: Tone } {
  if (minor > 0) return { phrase: 'you get back', tone: 'owed' };
  if (minor < 0) return { phrase: 'you owe', tone: 'owe' };
  return { phrase: 'settled up', tone: 'settled' };
}

export const nameOf = (ledger: Ledger, id: UserId) =>
  id === ledger.me.id ? 'You' : (ledger.users[id]?.name ?? 'Someone');

/** "1 person", "2 people" — a count that reads as words, never "1 people". */
export const peopleCount = (n: number) => `${n} ${n === 1 ? 'person' : 'people'}`;

/** Where an expense sits, from my side: its group, or who it was with. */
export function whereOf(expense: Expense, ledger: Ledger) {
  const me = ledger.me.id;
  if (expense.groupId) return ledger.groups.find((g) => g.id === expense.groupId)?.name ?? 'Group';
  const others = expense.splits.map((s) => s.userId).filter((id) => id !== me);
  return others.length === 0
    ? 'Just you'
    : `with ${others.map((id) => firstName(ledger.users[id], me)).join(', ')}`;
}

/** What one expense means for me, in words and its money tone. */
export function impactWords(expense: Expense, ledger: Ledger, money: (m: number) => string) {
  const me = ledger.me.id;
  const impact = impactOf(expense, me);
  if (impact.kind === 'lent')
    return { text: `you lent ${money(impact.amountMinor)}`, tone: 'owed' as Tone };
  if (impact.kind === 'borrowed')
    return { text: `you owe ${money(impact.amountMinor)}`, tone: 'owe' as Tone };
  if (impact.kind === 'not_involved')
    return { text: `${firstName(ledger.users[expense.paidBy], me)} paid`, tone: 'faint' as Tone };
  return { text: 'just yours', tone: 'muted' as Tone };
}

export function formatDay(iso: string): string {
  const date = new Date(iso);
  const today = new Date();
  const yesterday = new Date();
  yesterday.setDate(today.getDate() - 1);
  if (date.toDateString() === today.toDateString()) return 'Today';
  if (date.toDateString() === yesterday.toDateString()) return 'Yesterday';
  return date.toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' });
}
export const monthName = (date = new Date()) =>
  date.toLocaleDateString(undefined, { month: 'long' });
export function monthProgress(date = new Date()) {
  const days = new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();
  return { day: date.getDate(), days };
}
/** Items by calendar day, newest first, keeping the input order within a day. */
export function groupByDay<T>(items: T[], at: (item: T) => string) {
  const sections: { key: string; title: string; data: T[] }[] = [];
  for (const item of items) {
    const iso = at(item);
    const key = new Date(iso).toDateString();
    const last = sections[sections.length - 1];
    if (last && last.key === key) last.data.push(item);
    else sections.push({ key, title: formatDay(iso), data: [item] });
  }
  return sections;
}

/** A scanned link (web or app) or a typed code → the normalized code, or null. */
export function parseConnectCode(raw: string): string | null {
  // A person's card QR is a UPI payment code with their friend code in its note.
  const fromCard = cardCode(raw);
  if (fromCard) return fromCard;
  let value = raw.trim();
  if (value.toLowerCase().startsWith('soberspend://connect/')) value = value.slice(21);
  else if (/^https?:\/\/[^/]+\/app\/connect\//i.test(value))
    value = value.replace(/^https?:\/\/[^/]+\/app\/connect\//i, '').split(/[?#/]/)[0] ?? '';
  value = value.toUpperCase().replace(/\s+/g, '');
  if (/^[UG][A-Z0-9]{4,12}$/.test(value)) value = `${value[0]}-${value.slice(1)}`;
  return /^[UG]-[A-Z0-9]{4,12}$/.test(value) ? value : null;
}
/** What a QR carries: a link any camera can open (the same format as the phone app's). */
export const connectLink = (code: string) => `https://soberspend.taohq.org/app/connect/${code}`;

/**
 * Money given (a settlement) as a row reads it, from my side: "You gave Piyush" in the owed
 * tone (it comes back to me), "Piyush gave you" in the owe tone. The same words as the app.
 */
export function paymentWords(
  payment: Pick<Settlement, 'fromId' | 'toId'>,
  ledger: Ledger,
): { title: string; note: string; tone: Tone } {
  const me = ledger.me.id;
  const first = (id: UserId) => firstName(ledger.users[id], me);
  if (payment.fromId === me)
    return { title: `You gave ${first(payment.toId)}`, note: 'you gave', tone: 'owed' };
  if (payment.toId === me)
    return { title: `${first(payment.fromId)} gave you`, note: 'you got', tone: 'owe' };
  return {
    title: `${first(payment.fromId)} gave ${first(payment.toId)}`,
    note: 'payment',
    tone: 'faint',
  };
}
