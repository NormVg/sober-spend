/**
 * Payment QR codes, and the link that hands one to a UPI app.
 *
 * Two shapes, and they must not be treated alike:
 * - A **shop's** QR (a counter standee, an online checkout) may be signed. Rewriting one makes
 *   the app decline the payment, so it is handed over with every parameter it was scanned with.
 * - A **person's** QR is only their address, so it is rebuilt clean — and without an amount,
 *   because a person-to-person link that presets one is treated as a scam by some apps.
 *
 * Nothing here can tell whether a payment happened: no UPI app reports back. The expense is
 * what the person confirms, not what the bank says.
 */
import type { Category, Every } from './types';

/** The schemes a payment QR may arrive with. Anything else isn't a payment. */
const PAY_LINK = /^(?:upi|tez|ppe|phonepe|paytmmp):\/\/(?:upi\/)?pay(?=[?/]|$)/i;

/**
 * A UPI AutoPay mandate (`upi://mandate?…`): a standing instruction a shop asks you to approve
 * (Netflix, a gym). It is handed over exactly as scanned, never rewritten into a payment.
 */
const MANDATE_LINK = /^upi:\/\/mandate(?=[?/]|$)/i;

/** How often a mandate collects, as UPI spells it. Anything else isn't a subscription we track. */
const RECUR: Record<string, Every> = { MONTHLY: 'month', YEARLY: 'year' };

/** A VPA is `name@bank`. Both halves are constrained, so a mistyped one is refused outright. */
const VPA = /^[a-z0-9._-]{2,256}@[a-z][a-z0-9.-]{1,64}$/i;

export type UpiPayment = {
  /** Payee address, lowercased. */
  pa: string;
  /** Payee name, as the QR wrote it. */
  pn: string | null;
  /** Amount in minor units, when the QR carried one. Printed counter codes usually don't. */
  amountMinor: number | null;
  /** Merchant category code, when it's a shop's code. */
  mcc: string | null;
  /** What the QR says it's for, when it says anything. */
  note: string | null;
  /** A shop's code, or a signed one: hand it over exactly as scanned. */
  merchant: boolean;
  /** The scanned string, trimmed. */
  raw: string;
  /** An AutoPay mandate: always handed over as scanned (`raw`), never as `upi://pay`. */
  mandate?: boolean;
  /** How often a mandate collects, when it says monthly or yearly. */
  recur?: Every | null;
};

function decode(value: string): string {
  try {
    return decodeURIComponent(value.replace(/\+/g, ' '));
  } catch {
    return value;
  }
}

/** "850.00" (as a UPI code writes it) → 85000. Null when it isn't a positive amount. */
function rupeesToMinor(amount: string | undefined): number | null {
  if (!amount) return null;
  const value = Number.parseFloat(amount.replace(/[^0-9.]/g, ''));
  if (!Number.isFinite(value) || value <= 0) return null;
  const minor = Math.round(value * 100);
  return minor > 0 ? minor : null;
}

function minorToRupees(minor: number): string {
  return (minor / 100).toFixed(2);
}

/**
 * A UPI ID as typed into a profile, made tidy: trimmed and lowercased. Null when it isn't one
 * (`name@bank`), so a typo is refused instead of saved.
 */
export function normalizeUpiId(value: string): string | null {
  const id = value.trim().toLowerCase();
  return VPA.test(id) ? id : null;
}

/**
 * Paying a friend straight to the UPI ID they saved, as if their QR had been scanned with the
 * amount on it. Built like any other code, so the same hand-off to a UPI app works for it.
 */
export function friendPayment(upiId: string, name: string, amountMinor: number): UpiPayment {
  const params = [
    `pa=${encodeURIComponent(upiId).replace(/%40/g, '@')}`,
    `pn=${encodeURIComponent(name)}`,
    `am=${minorToRupees(amountMinor)}`,
    'cu=INR',
  ];
  return {
    pa: upiId,
    pn: name,
    amountMinor,
    mcc: null,
    note: null,
    merchant: false,
    raw: `upi://pay?${params.join('&')}`,
  };
}

const CARD_NOTE = 'Sober Spend ';
const CARD_CODE = /^Sober Spend (U-[A-Z0-9]{4,12})$/i;

/**
 * Your card's one QR. Any UPI app reads it as a plain payment to you (UPI ID and name, no
 * amount: the payer types it). Sober Spend reads your friend code from its note (`tn`), a
 * standard field every UPI app accepts, so the same code adds you as a friend there.
 */
export function payMeUri(upiId: string, name: string, code?: string): string {
  const note = code ? `&tn=${encodeURIComponent(CARD_NOTE + code)}` : '';
  return `upi://pay?pa=${encodeURIComponent(upiId).replace(/%40/g, '@')}&pn=${encodeURIComponent(name)}&cu=INR${note}`;
}

/** The friend code on a Sober Spend card's payment QR, or null for any other code. */
export function cardCode(raw: string): string | null {
  const note = parseUpiPayload(raw)?.note?.trim();
  const match = note ? CARD_CODE.exec(note) : null;
  return match?.[1] ? match[1].toUpperCase() : null;
}

/** Reads a scanned payment code or AutoPay mandate. Null when the string is neither. */
export function parseUpiPayload(raw: string): UpiPayment | null {
  const trimmed = raw.trim();
  const mandate = MANDATE_LINK.test(trimmed);
  if (!mandate && !PAY_LINK.test(trimmed)) return null;

  const query = trimmed.indexOf('?');
  if (query === -1) return null;

  const params = new Map<string, string>();
  for (const pair of trimmed.slice(query + 1).split('&')) {
    const equals = pair.indexOf('=');
    if (equals <= 0) continue;
    const key = decode(pair.slice(0, equals)).toLowerCase();
    // Codes sometimes repeat a key; the first one is the one to trust.
    if (!params.has(key)) params.set(key, decode(pair.slice(equals + 1)).trim());
  }

  const pa = params.get('pa')?.toLowerCase() ?? '';
  if (!VPA.test(pa)) return null;

  const mcc = params.get('mc')?.trim() ?? '';
  const signed = params.has('sign') || params.has('orgid');

  const payment: UpiPayment = {
    pa,
    pn: params.get('pn') || null,
    amountMinor: rupeesToMinor(params.get('am')),
    mcc: /^[0-9]{4}$/.test(mcc) ? mcc : null,
    note: params.get('tn') || null,
    merchant: signed || (!!mcc && !/^0+$/.test(mcc)),
    raw: trimmed,
  };
  if (!mandate) return payment;
  return {
    ...payment,
    // A mandate may give a ceiling (`mam`) rather than a fixed amount: the ceiling is the best
    // guess at what it collects.
    amountMinor: payment.amountMinor ?? rupeesToMinor(params.get('mam')),
    // Only a shop asks for a mandate, and it's never rewritten.
    merchant: true,
    mandate: true,
    recur: RECUR[(params.get('recur') ?? '').toUpperCase()] ?? null,
  };
}

/** Who gets paid, as words: the name on the code, or the first half of the address. */
export function payeeName(payment: UpiPayment): string {
  return payment.pn?.trim() || payment.pa.split('@')[0] || payment.pa;
}

/**
 * The link to open a UPI app with. The system offers whichever apps are installed — there is no
 * way to ask which those are, and no answer comes back once the person pays.
 *
 * `amountMinor` is what to put in the app when it's safe to fill it in:
 * - a shop's unsigned code gets it, so a printed standee opens with the amount ready;
 * - a signed code is never touched;
 * - a person's code only keeps the amount it came with, never one typed here.
 */
export function handoffUri(payment: UpiPayment, amountMinor: number | null = null): string {
  const amount = amountMinor && amountMinor > 0 ? amountMinor : payment.amountMinor;

  // A mandate is the shop's own request to approve: exactly as scanned, never a payment link.
  if (payment.mandate) return payment.raw;

  if (payment.merchant) {
    // Every parameter stays as scanned: a shop's code is validated against `sign`/`orgid`.
    // Only the scheme is normalised, so any installed app can take it rather than one brand.
    const query = payment.raw.slice(payment.raw.indexOf('?'));
    const alreadyHasAmount = /[?&]am=/.test(query);
    const marked = /[?&](sign|orgid)=/i.test(query);
    const filled =
      amount && !alreadyHasAmount && !marked ? `${query}&am=${minorToRupees(amount)}` : query;
    return `upi://pay${filled}`;
  }

  const params = [
    `pa=${encodeURIComponent(payment.pa).replace(/%40/g, '@')}`,
    `pn=${encodeURIComponent(payeeName(payment))}`,
    'cu=INR',
  ];
  // Only what the code itself asked for: never a number typed on our side.
  if (payment.amountMinor) params.push(`am=${minorToRupees(payment.amountMinor)}`);
  if (payment.note) params.push(`tn=${encodeURIComponent(payment.note)}`);
  return `upi://pay?${params.join('&')}`;
}

/** Merchant category codes for the kinds of shop people actually pay. */
const MCC_CATEGORY: Record<string, Category> = {
  '5812': 'food', // restaurants
  '5813': 'food', // bars
  '5814': 'food', // fast food
  '5462': 'food', // bakeries
  '5411': 'food', // grocery
  '4111': 'travel', // transport
  '4121': 'travel', // taxis
  '4131': 'travel', // buses
  '4011': 'travel', // railways
  '4511': 'travel', // airlines
  '7011': 'stay', // hotels
  '7832': 'fun', // cinema
  '7922': 'fun', // entertainment
  '7995': 'fun', // betting
  '4899': 'bills', // cable and telecom
  '4900': 'bills', // utilities
  '5311': 'shopping', // department stores
  '5651': 'shopping', // clothing
  '5732': 'shopping', // electronics
  '5999': 'shopping', // other retail
};

/** The kind of expense a code points at, or null when it says nothing useful. */
export function mccToCategory(mcc: string | null): Category | null {
  if (!mcc) return null;
  return MCC_CATEGORY[mcc] ?? null;
}

export type UpiAppId =
  | 'gpay'
  | 'phonepe'
  | 'paytm'
  | 'supermoney'
  | 'navi'
  | 'slice'
  | 'cred'
  | 'amazonpay'
  | 'mobikwik'
  | 'bhim'
  | 'any';

export type UpiAppInfo = {
  id: UpiAppId;
  label: string;
  /**
   * The link scheme (and path) that takes a payment, for iOS. Null where none is known: an
   * app's own scheme only opens it, and a payment path is never guessed. Such apps aren't
   * offered on iOS.
   */
  scheme: string | null;
  /** The Android package the app installs as; null for `any`. */
  packageName: string | null;
  /** Plain letters that stand in for the app where its icon can't be shown. Never a logo. */
  mark: string;
};

/**
 * The apps we name, in the order the picker lists them. `any` leaves it to the phone: Android
 * shows its chooser, while iOS hands `upi://` to whichever app claimed it (often WhatsApp),
 * which is why it isn't the default there.
 *
 * Package names are the Play Store ids (play.google.com/store/apps/details?id=…). Stored
 * choices keep working: ids are only ever added.
 */
export const UPI_APPS: readonly UpiAppInfo[] = [
  {
    id: 'gpay',
    label: 'Google Pay',
    scheme: 'tez://upi/pay',
    packageName: 'com.google.android.apps.nbu.paisa.user',
    mark: 'G',
  },
  {
    id: 'phonepe',
    label: 'PhonePe',
    scheme: 'phonepe://pay',
    packageName: 'com.phonepe.app',
    mark: 'Pe',
  },
  {
    id: 'paytm',
    label: 'Paytm',
    scheme: 'paytmmp://pay',
    packageName: 'net.one97.paytm',
    mark: 'P',
  },
  {
    id: 'supermoney',
    label: 'super.money',
    scheme: null,
    packageName: 'money.super.payments',
    mark: 'S',
  },
  { id: 'navi', label: 'Navi', scheme: null, packageName: 'com.naviapp', mark: 'N' },
  { id: 'slice', label: 'slice', scheme: null, packageName: 'indwin.c3.shareapp', mark: 'sl' },
  { id: 'cred', label: 'CRED', scheme: null, packageName: 'com.dreamplug.androidapp', mark: 'C' },
  {
    id: 'amazonpay',
    label: 'Amazon Pay',
    scheme: null,
    packageName: 'in.amazon.mShop.android.shopping',
    mark: 'A',
  },
  { id: 'mobikwik', label: 'MobiKwik', scheme: null, packageName: 'com.mobikwik_new', mark: 'M' },
  { id: 'bhim', label: 'BHIM', scheme: null, packageName: 'in.org.npci.upiapp', mark: 'B' },
  { id: 'any', label: 'Other UPI app', scheme: 'upi://pay', packageName: null, mark: 'U' },
];

/** The apps the picker names (everything but `any`). */
export const NAMED_UPI_APPS = UPI_APPS.filter(
  (app): app is UpiAppInfo & { id: Exclude<UpiAppId, 'any'>; packageName: string } =>
    app.id !== 'any' && app.packageName !== null,
);

/** The letters that stand in for an app's icon. */
export function upiAppMark(id: UpiAppId): string {
  return UPI_APPS.find((app) => app.id === id)?.mark ?? 'U';
}

export function upiAppLabel(id: UpiAppId): string {
  return UPI_APPS.find((app) => app.id === id)?.label ?? 'UPI app';
}

/**
 * The link aimed at one app: the same parameters `handoffUri` builds, behind that app's own
 * scheme. The reserved characters stay encoded; only the scheme and the `?` are ours.
 */
export function upiAppUri(
  id: UpiAppId,
  payment: UpiPayment,
  amountMinor: number | null = null,
): string {
  const link = handoffUri(payment, amountMinor);
  // A mandate isn't a payment: an app's own payment scheme would turn it into one.
  if (payment.mandate) return link;
  const app = UPI_APPS.find((a) => a.id === id);
  const query = link.indexOf('?');
  if (!app?.scheme || app.id === 'any' || query === -1) return link;
  return `${app.scheme}?${link.slice(query + 1)}`;
}

/**
 * The payment link encoded into the QR image handed to a UPI app on Android.
 *
 * Unlike `handoffUri`, the typed amount is set here, for a person and a shop alike, so the
 * UPI app opens ready to pay. A signed code is the one exception: it is returned as scanned,
 * so its signature stays valid, and the amount is typed in the UPI app instead.
 */
export function qrSharePayload(payment: UpiPayment, amountMinor: number | null = null): string {
  // A mandate goes into the image exactly as scanned: its amount and terms are the shop's.
  if (payment.mandate) return payment.raw;
  // Android intent matching is case-sensitive on schemes; QRs may print UPI://.
  const raw = payment.raw.replace(/^[a-z]+:/i, (scheme) => scheme.toLowerCase());
  const queryIndex = raw.indexOf('?');
  if (queryIndex === -1) return raw;

  const pairs = raw
    .slice(queryIndex + 1)
    .split('&')
    .filter(Boolean);
  const keyOf = (pair: string) => decode(pair.split('=')[0] ?? '').toLowerCase();

  if (pairs.some((pair) => keyOf(pair) === 'sign' || keyOf(pair) === 'orgid')) return raw;

  const kept = pairs.filter((pair) => keyOf(pair) !== 'am');
  if (amountMinor && amountMinor > 0) kept.push(`am=${minorToRupees(amountMinor)}`);
  if (!kept.some((pair) => keyOf(pair) === 'cu')) kept.push('cu=INR');
  return `${raw.slice(0, queryIndex)}?${kept.join('&')}`;
}
