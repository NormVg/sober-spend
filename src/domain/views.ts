import { groupNets, pairBalance, shareOf } from './balances';
import type { Expense, Group, GroupId, Ledger, User, UserId } from './types';

export type PersonBalance = {
  user: User;
  /** Positive: they owe me. Negative: I owe them. */
  balanceMinor: number;
  byGroup: Map<GroupId | null, number>;
};

export function peopleBalances(ledger: Ledger): PersonBalance[] {
  return ledger.friendIds
    .map((id) => {
      const { totalMinor, byGroup } = pairBalance(
        ledger.me.id,
        id,
        ledger.expenses,
        ledger.settlements,
      );
      const user = ledger.users[id];
      return user ? [{ user, balanceMinor: totalMinor, byGroup }] : [];
    })
    .flat()
    .sort(
      (a, b) =>
        Math.abs(b.balanceMinor) - Math.abs(a.balanceMinor) ||
        a.user.name.localeCompare(b.user.name),
    );
}

export function totals(people: PersonBalance[]) {
  let owedToMe = 0;
  let iOwe = 0;
  for (const p of people) {
    if (p.balanceMinor > 0) owedToMe += p.balanceMinor;
    else iOwe -= p.balanceMinor;
  }
  return { owedToMe, iOwe, net: owedToMe - iOwe };
}

export function groupSummary(ledger: Ledger, group: Group) {
  const expenses = ledger.expenses.filter((e) => e.groupId === group.id);
  const settlements = ledger.settlements.filter((s) => s.groupId === group.id);
  const nets = groupNets(group.memberIds, expenses, settlements);
  const spentMinor = expenses.reduce((sum, e) => sum + e.amountMinor, 0);
  return { expenses, nets, myNet: nets.get(ledger.me.id) ?? 0, spentMinor };
}

/** Expenses shared between me and one other person, across all groups. */
export function sharedExpenses(ledger: Ledger, otherId: UserId): Expense[] {
  const me = ledger.me.id;
  const touches = (e: Expense, id: UserId) =>
    e.paidBy === id || e.splits.some((s) => s.userId === id);
  return ledger.expenses.filter((e) => touches(e, me) && touches(e, otherId));
}

export type Impact =
  | { kind: 'personal' }
  | { kind: 'lent'; amountMinor: number }
  | { kind: 'borrowed'; amountMinor: number }
  | { kind: 'not_involved' };

/** How one expense moves my money: did I lend, borrow, or just spend? */
export function impactOf(expense: Expense, me: UserId): Impact {
  const mine = shareOf(expense, me);
  if (expense.paidBy === me) {
    const lent = expense.amountMinor - mine;
    return lent > 0 ? { kind: 'lent', amountMinor: lent } : { kind: 'personal' };
  }
  return mine > 0 ? { kind: 'borrowed', amountMinor: mine } : { kind: 'not_involved' };
}

export function firstName(user: User | undefined, me: UserId): string {
  if (!user) return 'Someone';
  return user.id === me ? 'You' : (user.name.split(' ')[0] ?? user.name);
}

/**
 * Whether an expense was really money changing hands, and which way from my side: an expense
 * I added between exactly two people (me one of them), where one paid and the other's share
 * is the whole amount. `gave` when I paid, `got` when the other did; null for anything else.
 * The server checks the same shape before turning it into a payment.
 */
export function moneyGivenShape(expense: Expense, me: UserId): 'gave' | 'got' | null {
  if (expense.createdBy !== me) return null;
  const people = new Set([expense.paidBy, ...expense.splits.map((s) => s.userId)]);
  const other = [...people].find((id) => id !== expense.paidBy);
  if (people.size !== 2 || !other || !people.has(me)) return null;
  const otherShare = expense.splits.find((s) => s.userId === other)?.shareMinor ?? 0;
  if (otherShare !== expense.amountMinor) return null;
  return expense.paidBy === me ? 'gave' : 'got';
}
