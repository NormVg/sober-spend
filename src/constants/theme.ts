/**
 * Sober Spend design tokens.
 *
 * A ledger in the dark. Hierarchy comes from three levels of contrast, not from more colors:
 *   1. blush  — the one thing to look at on a screen: the hero amount, the primary action.
 *   2. text   — everything readable: titles, row amounts.
 *   3. muted / faint — supporting words, then placeholders and inactive marks.
 * Raspberry is the brand accent (rules, the wordmark dot). Money has its own two meanings:
 * green-mint for money coming to you, coral for money you owe. Categories carry a color tag.
 * Every color, font, size and radius in the app comes from here. Identical on iOS and Android.
 */
import '@/global.css';

export const Colors = {
  /** Page. */
  ink: '#0B0909',
  /** Raised surfaces: inputs, chips, pressed rows. */
  surface: '#171214',
  surfaceHigh: '#231B1F',
  /** Level 1: the hero number and the primary action. Use once per screen. */
  blush: '#FFD3DE',
  /** Level 2: titles, row amounts, body text. */
  text: '#F6ECEF',
  /** Level 3: supporting words. */
  muted: '#9A8990',
  /** Level 4: placeholders, inactive marks, quiet numbers. */
  faint: '#5B4B52',
  /** Separators between rows. */
  hairline: '#231A1E',
  /** Brand accent: the ledger rule under a hero, the wordmark dot. */
  rule: '#D23F72',
  ruleTrack: '#331720',
  /** Money coming to you: owed to you, you lent. */
  owed: '#8BE3B4',
  /** Money going from you: you owe, you borrowed. */
  owe: '#FF8A73',
  /** Zero / settled. */
  settled: '#6B5B62',
  onBlush: '#0B0909',
  /** Destructive actions only (sign out, delete). A true red, distinct from the coral of "you owe". */
  danger: '#FF4D5A',
} as const;

export type ColorName = keyof typeof Colors;

/** One family, Bricolage Grotesque, in five weights. Loaded in the root layout. */
export const Fonts = {
  regular: 'BricolageGrotesque_400Regular',
  medium: 'BricolageGrotesque_500Medium',
  semibold: 'BricolageGrotesque_600SemiBold',
  bold: 'BricolageGrotesque_700Bold',
  heavy: 'BricolageGrotesque_800ExtraBold',
} as const;

export const Spacing = {
  half: 2,
  one: 4,
  two: 8,
  three: 16,
  four: 24,
  five: 32,
  six: 64,
} as const;

export const Radius = { sm: 10, md: 16, lg: 24, pill: 999 } as const;

/** Thickness of a ledger rule. */
export const RuleWeight = 4;

export const MaxContentWidth = 640;
