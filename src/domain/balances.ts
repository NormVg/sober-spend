import type { Expense, GroupId, Settlement, Split, UserId } from './types';

/**
 * Splits `totalMinor` equally between `userIds`. Leftover minor units go to the
 * first participants, so shares always add up to the total exactly.
 */
export function splitEqually(totalMinor: number, userIds: UserId[]): Split[] {
  if (userIds.length === 0) return [];
  const base = Math.floor(totalMinor / userIds.length);
  const remainder = totalMinor - base * userIds.length;
  return userIds.map((userId, i) => ({ userId, shareMinor: base + (i < remainder ? 1 : 0) }));
}

export type SplitResult =
  | {
      ok: true;
      splits: Split[];
      /** Shared equally by the people without a fixed amount. */ remainderMinor: number;
    }
  | {
      ok: false;
      reason: 'over' | 'under';
      /** How far off the fixed amounts are. */ differenceMinor: number;
    };

/**
 * Split with some shares fixed ("Riya had the ₹400 pizza") and the rest shared equally by
 * everyone else. Shares always sum to the total; if they can't, says by how much and which way.
 * Fixed amounts for people outside `userIds` are ignored.
 */
export function splitWithFixed(
  totalMinor: number,
  userIds: UserId[],
  fixed: Partial<Record<UserId, number>>,
): SplitResult {
  const isFixed = (id: UserId) => fixed[id] !== undefined;
  const fixedSum = userIds.reduce((sum, id) => sum + (fixed[id] ?? 0), 0);
  const rest = userIds.filter((id) => !isFixed(id));
  const remainderMinor = totalMinor - fixedSum;

  if (remainderMinor < 0) return { ok: false, reason: 'over', differenceMinor: -remainderMinor };
  if (rest.length === 0 && remainderMinor > 0)
    return { ok: false, reason: 'under', differenceMinor: remainderMinor };

  const shared = new Map(splitEqually(remainderMinor, rest).map((s) => [s.userId, s.shareMinor]));
  return {
    ok: true,
    remainderMinor,
    splits: userIds.map((userId) => ({
      userId,
      shareMinor: isFixed(userId) ? (fixed[userId] ?? 0) : (shared.get(userId) ?? 0),
    })),
  };
}

export function shareOf(expense: Expense, userId: UserId): number {
  return expense.splits.find((s) => s.userId === userId)?.shareMinor ?? 0;
}

/**
 * What `other` owes `me` through one expense. Positive: they owe me. Negative: I owe them.
 * Only the payer is owed money, so expenses paid by a third person don't count between us.
 */
function expenseEffect(expense: Expense, me: UserId, other: UserId): number {
  if (expense.paidBy === me) return shareOf(expense, other);
  if (expense.paidBy === other) return -shareOf(expense, me);
  return 0;
}

function settlementEffect(settlement: Settlement, me: UserId, other: UserId): number {
  if (settlement.fromId === other && settlement.toId === me) return -settlement.amountMinor;
  if (settlement.fromId === me && settlement.toId === other) return settlement.amountMinor;
  return 0;
}

export type PairBalance = {
  /** Positive: `other` owes `me`. Negative: `me` owes `other`. */
  totalMinor: number;
  /** The same total broken down by group. The `null` key holds non-group activity. */
  byGroup: Map<GroupId | null, number>;
};

export function pairBalance(
  me: UserId,
  other: UserId,
  expenses: Expense[],
  settlements: Settlement[],
): PairBalance {
  const byGroup = new Map<GroupId | null, number>();
  const add = (groupId: GroupId | null, value: number) => {
    if (value !== 0) byGroup.set(groupId, (byGroup.get(groupId) ?? 0) + value);
  };
  for (const e of expenses) add(e.groupId, expenseEffect(e, me, other));
  for (const s of settlements) add(s.groupId, settlementEffect(s, me, other));

  let totalMinor = 0;
  for (const value of byGroup.values()) totalMinor += value;
  return { totalMinor, byGroup };
}

/** Balance with every person `me` shares activity with. Positive: they owe me. */
export function balancesWithEveryone(
  me: UserId,
  people: UserId[],
  expenses: Expense[],
  settlements: Settlement[],
): Map<UserId, number> {
  const result = new Map<UserId, number>();
  for (const id of people) {
    if (id !== me) result.set(id, pairBalance(me, id, expenses, settlements).totalMinor);
  }
  return result;
}

/** Each member's net position inside one group. Positive: the group owes them. */
export function groupNets(
  memberIds: UserId[],
  expenses: Expense[],
  settlements: Settlement[],
): Map<UserId, number> {
  const nets = new Map<UserId, number>(memberIds.map((id) => [id, 0]));
  const bump = (id: UserId, value: number) => nets.set(id, (nets.get(id) ?? 0) + value);
  for (const e of expenses) {
    bump(e.paidBy, e.amountMinor);
    for (const s of e.splits) bump(s.userId, -s.shareMinor);
  }
  for (const s of settlements) {
    bump(s.fromId, s.amountMinor);
    bump(s.toId, -s.amountMinor);
  }
  return nets;
}

/** Personal spending: the user's own share of every expense they're part of. */
export function spentBy(
  userId: UserId,
  expenses: Expense[],
  range?: { from: Date; to: Date },
): number {
  return expenses
    .filter((e) => {
      if (!range) return true;
      const at = new Date(e.createdAt).getTime();
      return at >= range.from.getTime() && at < range.to.getTime();
    })
    .reduce((sum, e) => sum + shareOf(e, userId), 0);
}

export function monthRange(date = new Date()) {
  return {
    from: new Date(date.getFullYear(), date.getMonth(), 1),
    to: new Date(date.getFullYear(), date.getMonth() + 1, 1),
  };
}

/**
 * My balance with someone after recording a payment between us. Positive: they owe me.
 * `i_paid` moves it up (I've given them money), `they_paid` moves it down.
 */
export function balanceAfterSettlement(
  balanceMinor: number,
  amountMinor: number,
  direction: 'i_paid' | 'they_paid',
): number {
  return direction === 'i_paid' ? balanceMinor + amountMinor : balanceMinor - amountMinor;
}
