import type { ColorName } from '@/constants/theme';

/** Words and color for a balance seen from my side. Positive: they owe me. */
export function balanceWords(balanceMinor: number): { phrase: string; color: ColorName } {
  if (balanceMinor > 0) return { phrase: 'owes you', color: 'owed' };
  if (balanceMinor < 0) return { phrase: 'you owe', color: 'owe' };
  return { phrase: 'settled up', color: 'settled' };
}

/** Same idea for my position in a group. Positive: the group owes me. */
export function groupWords(netMinor: number): { phrase: string; color: ColorName } {
  if (netMinor > 0) return { phrase: 'you get back', color: 'owed' };
  if (netMinor < 0) return { phrase: 'you owe', color: 'owe' };
  return { phrase: 'settled up', color: 'settled' };
}
