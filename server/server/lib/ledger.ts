import { and, desc, eq, exists, inArray, isNull, or } from 'drizzle-orm';

import type { Category, Expense, Group, Ledger, Settlement, User } from '#domain/types';

import { db } from '../db/client';
import { expense, expenseSplit, group, groupMember, settlement, user } from '../db/schema';
import { apiError } from './errors';
import { connectedTo, friendIds } from './graph';

const iso = (d: Date) => d.toISOString();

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

export async function groupWithMembers(id: string): Promise<Group | null> {
  const [row] = await db.select().from(group).where(eq(group.id, id));
  if (!row) return null;
  const members = await db
    .select({ userId: groupMember.userId })
    .from(groupMember)
    .where(eq(groupMember.groupId, id))
    .orderBy(groupMember.joinedAt);
  return {
    id: row.id,
    name: row.name,
    inviteCode: row.inviteCode,
    createdBy: row.createdBy,
    createdAt: iso(row.createdAt),
    memberIds: members.map((m) => m.userId),
  };
}

/**
 * Everything `me` may see: their groups, expenses in those groups or that involve them,
 * settlements in their groups or with them, and the people behind all of it.
 */
export async function loadLedger(me: string): Promise<Ledger> {
  const groupRows = await db
    .select({ group })
    .from(group)
    .innerJoin(groupMember, eq(groupMember.groupId, group.id))
    .where(eq(groupMember.userId, me));
  const groupIds = groupRows.map((r) => r.group.id);

  const memberRows = groupIds.length
    ? await db
        .select()
        .from(groupMember)
        .where(inArray(groupMember.groupId, groupIds))
        .orderBy(groupMember.joinedAt)
    : [];

  const inMyGroups = groupIds.length ? inArray(expense.groupId, groupIds) : undefined;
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
  const expenseRows = await db
    .select()
    .from(expense)
    .where(inMyGroups ? or(inMyGroups, involvesMe) : involvesMe)
    .orderBy(desc(expense.createdAt));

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

  const settlementInGroups = groupIds.length ? inArray(settlement.groupId, groupIds) : undefined;
  const settlementWithMe = and(
    isNull(settlement.groupId),
    or(eq(settlement.fromId, me), eq(settlement.toId, me)),
  );
  const settlementRows = await db
    .select()
    .from(settlement)
    .where(settlementInGroups ? or(settlementInGroups, settlementWithMe) : settlementWithMe)
    .orderBy(desc(settlement.createdAt));

  const [connected, direct] = await Promise.all([connectedTo(db, me), friendIds(db, me)]);

  const visible = new Set<string>([me, ...connected]);
  for (const m of memberRows) visible.add(m.userId);
  for (const e of expenseRows) visible.add(e.paidBy);
  for (const s of splitRows) visible.add(s.userId);
  for (const s of settlementRows) {
    visible.add(s.fromId);
    visible.add(s.toId);
  }
  const userRows = await db
    .select({
      id: user.id,
      name: user.name,
      code: user.code,
      image: user.image,
      upiId: user.upiId,
      monthlyBudgetMinor: user.monthlyBudgetMinor,
    })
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

  const groups: Group[] = groupRows.map(({ group: g }) => ({
    id: g.id,
    name: g.name,
    inviteCode: g.inviteCode,
    createdBy: g.createdBy,
    createdAt: iso(g.createdAt),
    memberIds: memberRows.filter((m) => m.groupId === g.id).map((m) => m.userId),
  }));

  const expenses: Expense[] = expenseRows.map((e) => ({
    id: e.id,
    description: e.description,
    amountMinor: e.amountMinor,
    category: e.category as Category,
    paidBy: e.paidBy,
    splits: splitsBy.get(e.id) ?? [],
    groupId: e.groupId,
    createdBy: e.createdBy,
    createdAt: iso(e.createdAt),
  }));

  const settlements: Settlement[] = settlementRows.map((s) => ({
    id: s.id,
    fromId: s.fromId,
    toId: s.toId,
    amountMinor: s.amountMinor,
    groupId: s.groupId,
    createdAt: iso(s.createdAt),
  }));

  const meUser = users[me];
  if (!meUser) throw apiError('unauthorized', 'Sign in to continue.');
  return {
    me: meUser,
    users,
    friendIds: [...connected],
    directFriendIds: [...direct],
    groups,
    expenses,
    settlements,
  };
}
