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

/** Money given, from my side: "You gave Piyush" or "Piyush gave you". */
export function givenWords(iGave: boolean, name: string): string {
  return iGave ? `You gave ${name}` : `${name} gave you`;
}

/**
 * A payment (a settlement) as a row reads it: who gave whom, and the color of what it did to
 * the balance. Money I gave is coming back to me (`owed`); money I got, I now owe (`owe`).
 * Between two other people (in a group), it's only who gave whom.
 */
export function paymentWords(
  payment: { fromId: string; toId: string },
  me: string,
  nameOf: (id: string) => string,
): { title: string; color: ColorName } {
  if (payment.fromId === me)
    return { title: givenWords(true, nameOf(payment.toId)), color: 'owed' };
  if (payment.toId === me)
    return { title: givenWords(false, nameOf(payment.fromId)), color: 'owe' };
  return { title: `${nameOf(payment.fromId)} gave ${nameOf(payment.toId)}`, color: 'faint' };
}
