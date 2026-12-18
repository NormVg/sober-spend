/**
 * What kind of expense a scanned payment code is, when the code gives it away.
 *
 * First the merchant category code, when it's one we know. Then the words on the code: the
 * payee's name, the UPI ID before the @ (`swiggy.stores@axb`), and the note. Words match
 * whole, case and accents ignored, so "Vi" is never found inside "Vikram" and "gas" never
 * inside "Gaspar". A guess is only a starting point: the person can always pick another kind.
 */
import type { Category, Every } from './types';
import { mccToCategory, type UpiPayment } from './upi';

/** Codes the shared table leaves out but Indian counters print often. */
const MORE_MCC: Record<string, Category> = {
  '5499': 'food', // snacks, sweets, dairy
  '5441': 'food', // confectionery
  '5541': 'travel', // fuel stations
  '5542': 'travel', // fuel dispensers
  '4784': 'travel', // tolls
  '4722': 'travel', // travel agents
  '7012': 'stay', // timeshares
  '4812': 'bills', // telecom equipment and recharges
  '4814': 'bills', // telecom services
  '6300': 'bills', // insurance
  '5912': 'other', // pharmacies
  '8062': 'other', // hospitals
  '5331': 'shopping', // variety stores
  '5661': 'shopping', // shoes
  '5691': 'shopping', // clothing
  '5945': 'shopping', // toys and games
};

/**
 * Words that give a payee away. A plain word matches a whole word, or that word with an "s"
 * ("hotel" finds "Hotels"; not for two-letter words, so "vi" never finds "Vis"). A word ending in `*` is a brand that also starts longer words, as
 * UPI IDs run words together ("swiggystores", "zomatoorder"). Short or common brands are
 * whole words only: "ola" must not find "Olafur", nor "jio" find "JioMart".
 */
const KEYWORDS: Record<Category, readonly string[]> = {
  food: [
    'swiggy*',
    'zomato*',
    'eatfit*',
    'eatsure*',
    'domino*',
    'mcdonald*',
    'kfc',
    'starbucks*',
    'chaayos*',
    'haldiram*',
    'subway',
    'burger',
    'pizza',
    'pizzeria',
    'biryani',
    'cafe',
    'coffee',
    'chai',
    'restaurant',
    'dhaba',
    'bakery',
    'bakers',
    'sweets',
    'mithai',
    'canteen',
    'kitchen',
    'juice',
    'food',
    'eatery',
  ],
  travel: [
    'uber',
    'uberindia',
    'ola',
    'olacabs*',
    'rapido*',
    'irctc*',
    'redbus*',
    'abhibus*',
    'makemytrip*',
    'goibibo*',
    'cleartrip*',
    'ixigo*',
    'indigo',
    'metro',
    'fastag*',
    'toll',
    'parking',
    'petrol',
    'diesel',
    'fuel',
    'petroleum',
    'indianoil*',
    'iocl',
    'hpcl',
    'bpcl',
    'cab',
    'taxi',
  ],
  stay: [
    'oyo',
    'oyorooms*',
    'hotel',
    'airbnb*',
    'pg',
    'hostel',
    'zostel*',
    'treebo*',
    'fabhotels*',
    'resort',
    'lodge',
  ],
  fun: [
    'bookmyshow*',
    'pvr',
    'pvrinox*',
    'inox',
    'cinepolis*',
    'cinema',
    'netflix*',
    'spotify*',
    'hotstar*',
    'steam',
    'playstation',
    'bowling',
    'gaming',
  ],
  bills: [
    'airtel*',
    'jio',
    'jiofiber*',
    'vi',
    'bsnl',
    'actfibernet*',
    'bescom*',
    'tatapower*',
    'electricity',
    'recharge',
    'broadband',
    'gas',
    'water',
    'insurance',
    'lic',
  ],
  shopping: [
    'amazon*',
    'flipkart*',
    'myntra*',
    'ajio*',
    'meesho*',
    'blinkit*',
    'zepto*',
    'bigbasket*',
    'dmart*',
    'instamart*',
    'jiomart*',
    'nykaa*',
    'decathlon*',
    'croma*',
    'lenskart*',
    'ikea',
    'reliance',
    'supermarket',
    'mall',
    'fashion',
    'garments',
    'footwear',
    'electronics',
    'mart',
    'store',
    'shop',
  ],
  // No health kind exists; a pharmacy or clinic is "other" rather than a shopping spree.
  other: [
    'apollo*',
    'medplus*',
    'netmeds*',
    'pharmeasy*',
    'tata1mg*',
    '1mg',
    'pharmacy',
    'pharma',
    'chemist',
    'medical',
    'hospital',
    'clinic',
  ],
};

/**
 * Generic shop words, beaten by anything more specific: "Chai Point Store" is food and
 * "Apollo Pharmacy Store" is a pharmacy, not just a store.
 */
const WEAK = new Set(['mart', 'store', 'shop']);

type Rule = { word: string; prefix: boolean; category: Category };

const RULES: Rule[] = (Object.keys(KEYWORDS) as Category[]).flatMap((category) =>
  KEYWORDS[category].map((entry) => ({
    word: entry.replace(/\*$/, ''),
    prefix: entry.endsWith('*'),
    category,
  })),
);

/** "McDonald's Café" → ["mcdonalds", "cafe"]. */
function words(text: string): string[] {
  return text
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .replace(/['’]/g, '')
    .split(/[^a-z0-9]+/)
    .filter(Boolean);
}

function ruleFor(word: string): Rule | null {
  return (
    RULES.find((r) => word === r.word || (r.word.length > 2 && word === `${r.word}s`)) ??
    RULES.find((r) => r.prefix && word.startsWith(r.word)) ??
    null
  );
}

/**
 * The kind of expense a payment code most likely is, or null when nothing on it says.
 * Pure, so the form and its tests read the same answer.
 */
export function guessCategory(
  payment: Pick<UpiPayment, 'mcc' | 'pn' | 'pa' | 'note'>,
): Category | null {
  const fromCode = mccToCategory(payment.mcc) ?? (payment.mcc ? MORE_MCC[payment.mcc] : undefined);
  if (fromCode) return fromCode;

  const handle = payment.pa.split('@')[0] ?? '';
  let weak: Category | null = null;
  for (const text of [payment.pn, handle, payment.note]) {
    if (!text) continue;
    for (const word of words(text)) {
      const rule = ruleFor(word);
      if (!rule) continue;
      if (!WEAK.has(rule.word)) return rule.category;
      weak ??= rule.category;
    }
  }
  return weak;
}

/**
 * Subscription brands, as whole words in order: "Netflix", "YouTube Premium", "cult.fit".
 * Whole words only, so a shop called "Applebee's" or "Gymkhana Stores" isn't taken for one.
 */
const SUBSCRIPTION_BRANDS: readonly (readonly string[])[] = [
  ['netflix'],
  ['spotify'],
  ['youtube', 'premium'],
  ['prime', 'video'],
  ['amazon', 'prime'],
  ['hotstar'],
  ['jiocinema'],
  ['sonyliv'],
  ['zee5'],
  ['apple'],
  ['icloud'],
  ['google', 'play'],
  ['chatgpt'],
  ['openai'],
  ['cult', 'fit'],
  ['cultfit'],
  ['gym'],
];

/** Merchant category codes for things that renew: streaming, digital goods, clubs. */
const SUBSCRIPTION_MCC = new Set(['4899', '5815', '5816', '5817', '5818', '7997']);

function hasPhrase(list: string[], phrase: readonly string[]): boolean {
  return list.some((_, i) => phrase.every((word, j) => list[i + j] === word));
}

/**
 * Whether a payment code looks like a subscription, and how often it renews; null when nothing
 * says so. A mandate's own `recur` comes first; then a known brand or a subscription-like
 * merchant code, which renew monthly. Only a hint: the person sets Repeats as they like.
 */
export function guessRepeats(
  payment: Pick<UpiPayment, 'mcc' | 'pn' | 'pa' | 'note' | 'recur'>,
): Every | null {
  if (payment.recur) return payment.recur;
  const handle = payment.pa.split('@')[0] ?? '';
  for (const text of [payment.pn, handle, payment.note]) {
    if (!text) continue;
    const list = words(text);
    if (SUBSCRIPTION_BRANDS.some((brand) => hasPhrase(list, brand))) return 'month';
  }
  if (payment.mcc && SUBSCRIPTION_MCC.has(payment.mcc)) return 'month';
  return null;
}
