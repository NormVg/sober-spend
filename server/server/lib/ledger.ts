import { and, desc, eq, exists, inArray, isNull, or } from 'drizzle-orm';

import type {
  Category,
  Expense,
  Group,
  JoinRequest,
  Ledger,
  Settlement,
  User,
} from '#domain/types';

import { db } from '../db/client';
import {
  expense,
  expenseSplit,
  group,
  groupJoinRequest,
  groupMember,
  settlement,
  user,
} from '../db/schema';
import { apiError } from './errors';
import { friendIds } from './graph';
import { listSubscriptions } from './subscriptions';

/** The columns of a person anyone connected to them may see (never their email). */
export const publicUserColumns = {
  id: user.id,
  name: user.name,
  code: user.code,
  image: user.image,
  upiId: user.upiId,
};

export function toUser(row: {
  id: string;
  name: string;
  code: string | null;
  image?: string | null;
  upiId?: string | null;
}): User {
  return {
    id: row.id,
    name: row.name,
    code: row.code ?? '',
    image: row.image ?? null,
    upiId: row.upiId ?? null,
  };
}

/** The signed-in user as they see themselves: what friends see, plus what's only theirs. */
export function toMe(
  row: Parameters<typeof toUser>[0] & { monthlyBudgetMinor?: number | null },
): User {
  return { ...toUser(row), monthlyBudgetMinor: row.monthlyBudgetMinor ?? null };
}

export function toGroup(row: typeof group.$inferSelect, memberIds: string[]): Group {
  return {
    id: row.id,
    name: row.name,
    inviteCode: row.inviteCode,
    createdBy: row.createdBy,
    createdAt: row.createdAt.toISOString(),
    memberIds,
    askBeforeJoin: row.askBeforeJoin,
  };
}

export function toExpense(row: typeof expense.$inferSelect, splits: Expense['splits']): Expense {
  return {
    id: row.id,
    description: row.description,
    amountMinor: row.amountMinor,
    category: row.category as Category,
    paidBy: row.paidBy,
    splits,
    groupId: row.groupId,
    createdBy: row.createdBy,
    createdAt: row.createdAt.toISOString(),
  };
}

export function toSettlement(row: typeof settlement.$inferSelect): Settlement {
  return {
    id: row.id,
    fromId: row.fromId,
    toId: row.toId,
    amountMinor: row.amountMinor,
    groupId: row.groupId,
    note: row.note,
    createdAt: row.createdAt.toISOString(),
  };
}

export async function groupWithMembers(id: string): Promise<Group | null> {
  const [[row], members] = await Promise.all([
    db.select().from(group).where(eq(group.id, id)),
    db
      .select({ userId: groupMember.userId })
      .from(groupMember)
      .where(eq(groupMember.groupId, id))
      .orderBy(groupMember.joinedAt),
  ]);
  if (!row) return null;
  return toGroup(
    row,
    members.map((m) => m.userId),
  );
}

/**
 * Everything `me` may see: their groups, expenses in those groups or that involve them,
 * settlements in their groups or with them, and the people behind all of it.
 *
 * Four round trips: my groups; then their members, the expenses, the settlements, my
 * friends, the requests to join my groups and my subscriptions together; then the splits and
 * the people together.
 */
export async function loadLedger(me: string): Promise<Ledger> {
  const groupRows = await db
    .select({ group })
    .from(group)
    .innerJoin(groupMember, eq(groupMember.groupId, group.id))
    .where(eq(groupMember.userId, me));
  const groupIds = groupRows.map((r) => r.group.id);

  const involvesMe = and(
    isNull(expense.groupId),
    or(
      eq(expense.paidBy, me),
      exists(
        db
          .select({ one: expenseSplit.expenseId })
          .from(expenseSplit)
          .where(and(eq(expenseSplit.expenseId, expense.id), eq(expenseSplit.userId, me))),
      ),
    ),
  );
  const settlementWithMe = and(
    isNull(settlement.groupId),
    or(eq(settlement.fromId, me), eq(settlement.toId, me)),
  );

  const [memberRows, expenseRows, settlementRows, direct, requestRows, subscriptions] =
    await Promise.all([
      groupIds.length
        ? db
            .select()
            .from(groupMember)
            .where(inArray(groupMember.groupId, groupIds))
            .orderBy(groupMember.joinedAt)
        : [],
      db
        .select()
        .from(expense)
        .where(groupIds.length ? or(inArray(expense.groupId, groupIds), involvesMe) : involvesMe)
        .orderBy(desc(expense.createdAt)),
      db
        .select()
        .from(settlement)
        .where(
          groupIds.length
            ? or(inArray(settlement.groupId, groupIds), settlementWithMe)
            : settlementWithMe,
        )
        .orderBy(desc(settlement.createdAt)),
      friendIds(db, me),
      // Who's waiting to join my groups. They aren't connected to me yet, so they come with
      // their public details here rather than in `users`.
      groupIds.length
        ? db
            .select({ request: groupJoinRequest, user: publicUserColumns })
            .from(groupJoinRequest)
            .innerJoin(user, eq(user.id, groupJoinRequest.userId))
            .where(inArray(groupJoinRequest.groupId, groupIds))
            .orderBy(groupJoinRequest.createdAt)
        : [],
      // Mine alone: nobody else's subscriptions are ever in my ledger.
      listSubscriptions(me),
    ]);

  // Everyone I can split with: direct friends and everyone in my groups (graph.connectedTo,
  // from rows already loaded).
  const connected = new Set(direct);
  for (const m of memberRows) connected.add(m.userId);
  connected.delete(me);

  const splitRows = expenseRows.length
    ? await db
        .select()
        .from(expenseSplit)
        .where(
          inArray(
            expenseSplit.expenseId,
            expenseRows.map((e) => e.id),
          ),
        )
    : [];

  const visible = new Set<string>([me, ...connected]);
  for (const e of expenseRows) visible.add(e.paidBy);
  for (const s of splitRows) visible.add(s.userId);
  for (const s of settlementRows) {
    visible.add(s.fromId);
    visible.add(s.toId);
  }
  const userRows = await db
    // The budget is selected for everyone here but only `toMe` (the signed-in user) keeps it.
    .select({ ...publicUserColumns, monthlyBudgetMinor: user.monthlyBudgetMinor })
    .from(user)
    .where(inArray(user.id, [...visible]));
  // `toUser` leaves the budget out, so friends never see it; only `me` carries theirs.
  const users: Record<string, User> = {};
  for (const u of userRows) users[u.id] = u.id === me ? toMe(u) : toUser(u);

  const splitsBy = new Map<string, Expense['splits']>();
  for (const s of splitRows) {
    const list = splitsBy.get(s.expenseId) ?? [];
    list.push({ userId: s.userId, shareMinor: s.shareMinor });
    splitsBy.set(s.expenseId, list);
  }
  const membersBy = new Map<string, string[]>();
  for (const m of memberRows) {
    const list = membersBy.get(m.groupId) ?? [];
    list.push(m.userId);
    membersBy.set(m.groupId, list);
  }

  const meUser = users[me];
  if (!meUser) throw apiError('unauthorized', 'Sign in to continue.');
  return {
    me: meUser,
    users,
    friendIds: [...connected],
    directFriendIds: [...direct],
    groups: groupRows.map(({ group: g }) => toGroup(g, membersBy.get(g.id) ?? [])),
    joinRequests: requestRows.map((r): JoinRequest => ({
      groupId: r.request.groupId,
      user: toUser(r.user),
      createdAt: r.request.createdAt.toISOString(),
    })),
    expenses: expenseRows.map((e) => toExpense(e, splitsBy.get(e.id) ?? [])),
    settlements: settlementRows.map(toSettlement),
    subscriptions,
  };
}
