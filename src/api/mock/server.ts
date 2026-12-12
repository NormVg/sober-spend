/**
 * In-app mock backend. It enforces the same rules a real server would (who can see what,
 * who can join which group) and persists to SQLite on the device, so the app behaves like
 * a real multi-user product while the backend doesn't exist yet.
 *
 * Replace by implementing `Api` against a real server in `src/api/http.ts` (see AGENTS.md).
 */
import Storage from 'expo-sqlite/kv-store';

import { splitWithFixed } from '@/domain/balances';
import type { Expense, Group, Ledger, Settlement, User, UserId } from '@/domain/types';
import { sessionStore, type AuthProvider } from '@/features/session/session';
import { randomId, shareCode } from '@/lib/id';

import { ApiError, type Api, type NewExpense } from '../types';
import { seedFor } from './seed';

const DB_KEY = 'mock-server:v1';
const LATENCY_MS = 180;

export type MockDb = {
  users: Record<UserId, User>;
  accounts: Partial<Record<AuthProvider, UserId>>;
  /** Undirected friendships, stored as sorted "a|b" keys. */
  friendships: string[];
  groups: Group[];
  expenses: Expense[];
  settlements: Settlement[];
};

const emptyDb = (): MockDb => ({
  users: {},
  accounts: {},
  friendships: [],
  groups: [],
  expenses: [],
  settlements: [],
});

function load(): MockDb {
  try {
    const raw = Storage.getItemSync(DB_KEY);
    return raw ? (JSON.parse(raw) as MockDb) : emptyDb();
  } catch {
    return emptyDb();
  }
}

let db = load();

function save() {
  Storage.setItemSync(DB_KEY, JSON.stringify(db));
}

const delay = () => new Promise((r) => setTimeout(r, LATENCY_MS));
const pairKey = (a: UserId, b: UserId) => [a, b].sort().join('|');

function currentUserId(): UserId {
  const session = sessionStore.get();
  if (!session || !db.users[session.userId])
    throw new ApiError('Sign in to continue.', 'unauthorized');
  return session.userId;
}

function friendsOf(userId: UserId): Set<UserId> {
  const out = new Set<UserId>();
  for (const key of db.friendships) {
    const [a, b] = key.split('|');
    if (a === userId) out.add(b);
    if (b === userId) out.add(a);
  }
  return out;
}

/** Direct friends plus everyone who shares a group with the user. */
function connectedTo(userId: UserId): Set<UserId> {
  const out = friendsOf(userId);
  for (const g of db.groups)
    if (g.memberIds.includes(userId)) g.memberIds.forEach((id) => out.add(id));
  out.delete(userId);
  return out;
}

function involves(expense: Expense, userId: UserId) {
  return expense.paidBy === userId || expense.splits.some((s) => s.userId === userId);
}

export const mockApi: Api = {
  async signIn({ provider, name }) {
    await delay();
    const trimmed = name.trim();
    if (!trimmed) throw new ApiError('Enter your name.', 'invalid');

    let userId = db.accounts[provider];
    if (!userId || !db.users[userId]) {
      userId = randomId('usr');
      db.users[userId] = { id: userId, name: trimmed, code: shareCode('U') };
      db.accounts[provider] = userId;
      seedFor(db, userId);
      save();
    }
    return { userId, provider, token: randomId('tok') };
  },

  async signOut() {
    await delay();
  },

  async getLedger(): Promise<Ledger> {
    await delay();
    const me = currentUserId();
    const groups = db.groups.filter((g) => g.memberIds.includes(me));
    const groupIds = new Set(groups.map((g) => g.id));
    const expenses = db.expenses
      .filter((e) => (e.groupId ? groupIds.has(e.groupId) : involves(e, me)))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    const settlements = db.settlements
      .filter((s) => (s.groupId ? groupIds.has(s.groupId) : s.fromId === me || s.toId === me))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

    const connected = connectedTo(me);

    const visible = new Set<UserId>([me, ...connected]);
    for (const e of expenses) {
      visible.add(e.paidBy);
      e.splits.forEach((s) => visible.add(s.userId));
    }
    const users: Record<UserId, User> = {};
    for (const id of visible) if (db.users[id]) users[id] = db.users[id];

    return {
      me: db.users[me],
      users,
      friendIds: [...connected],
      groups,
      expenses,
      settlements,
    };
  },

  async updateProfile({ name }) {
    await delay();
    const me = currentUserId();
    const trimmed = name.trim();
    if (!trimmed) throw new ApiError('Enter your name.', 'invalid');
    db.users[me] = { ...db.users[me], name: trimmed };
    save();
    return db.users[me];
  },

  async connect(code) {
    await delay();
    const me = currentUserId();

    if (code.startsWith('U-')) {
      const user = Object.values(db.users).find((u) => u.code === code);
      if (!user)
        throw new ApiError(`No one has the code ${code}. Check it and try again.`, 'not_found');
      if (user.id === me) throw new ApiError('That’s your own code.', 'invalid');
      const key = pairKey(me, user.id);
      if (!db.friendships.includes(key)) db.friendships.push(key);
      save();
      return { kind: 'friend', user };
    }

    const group = db.groups.find((g) => g.inviteCode === code);
    if (!group)
      throw new ApiError(`No group uses the code ${code}. Check it and try again.`, 'not_found');
    if (!group.memberIds.includes(me)) group.memberIds.push(me);
    save();
    return { kind: 'group', group };
  },

  async createGroup({ name, memberIds }) {
    await delay();
    const me = currentUserId();
    const trimmed = name.trim();
    if (!trimmed) throw new ApiError('Give the group a name.', 'invalid');
    const friends = connectedTo(me);
    const members = [me, ...memberIds.filter((id) => id !== me && friends.has(id))];
    const group: Group = {
      id: randomId('grp'),
      name: trimmed,
      memberIds: members,
      inviteCode: shareCode('G'),
      createdBy: me,
      createdAt: new Date().toISOString(),
    };
    db.groups.push(group);
    save();
    return group;
  },

  async addExpense(input: NewExpense) {
    await delay();
    const me = currentUserId();
    if (!input.description.trim()) throw new ApiError('Say what it was for.', 'invalid');
    if (!Number.isInteger(input.amountMinor) || input.amountMinor <= 0)
      throw new ApiError('Enter an amount above zero.', 'invalid');
    if (input.participantIds.length === 0)
      throw new ApiError('Pick who it’s split between.', 'invalid');

    const everyone = new Set([input.paidBy, ...input.participantIds]);
    if (input.groupId) {
      const group = db.groups.find((g) => g.id === input.groupId && g.memberIds.includes(me));
      if (!group) throw new ApiError('That group doesn’t exist.', 'not_found');
      for (const id of everyone)
        if (!group.memberIds.includes(id))
          throw new ApiError('Everyone must be in the group.', 'invalid');
    } else {
      const allowed = connectedTo(me);
      allowed.add(me);
      for (const id of everyone)
        if (!allowed.has(id))
          throw new ApiError('You can only split with your friends.', 'invalid');
      if (!everyone.has(me)) throw new ApiError('You need to be part of the expense.', 'invalid');
    }

    const fixed = input.fixedShares ?? {};
    if (Object.values(fixed).some((v) => v === undefined || !Number.isInteger(v) || v < 0))
      throw new ApiError('Each exact amount must be zero or more.', 'invalid');
    const split = splitWithFixed(input.amountMinor, input.participantIds, fixed);
    if (!split.ok)
      throw new ApiError(
        split.reason === 'over'
          ? 'The exact amounts add up to more than the total.'
          : 'The exact amounts don’t add up to the total.',
        'invalid',
      );
    const splits = split.splits;

    const expense: Expense = {
      id: randomId('exp'),
      description: input.description.trim(),
      amountMinor: input.amountMinor,
      category: input.category,
      paidBy: input.paidBy,
      splits,
      groupId: input.groupId,
      createdBy: me,
      createdAt: new Date().toISOString(),
    };
    db.expenses.push(expense);
    save();
    return expense;
  },

  async deleteExpense(id) {
    await delay();
    const me = currentUserId();
    const expense = db.expenses.find((e) => e.id === id);
    if (!expense) throw new ApiError('That expense is already gone.', 'not_found');
    if (expense.createdBy !== me)
      throw new ApiError('Only the person who added it can delete it.', 'unauthorized');
    db.expenses = db.expenses.filter((e) => e.id !== id);
    save();
  },

  async settleUp({ withUserId, amountMinor, direction }) {
    await delay();
    const me = currentUserId();
    if (!Number.isInteger(amountMinor) || amountMinor <= 0)
      throw new ApiError('Enter an amount above zero.', 'invalid');
    if (!db.users[withUserId]) throw new ApiError('That person doesn’t exist.', 'not_found');
    const settlement: Settlement = {
      id: randomId('stl'),
      fromId: direction === 'i_paid' ? me : withUserId,
      toId: direction === 'i_paid' ? withUserId : me,
      amountMinor,
      groupId: null,
      createdAt: new Date().toISOString(),
    };
    db.settlements.push(settlement);
    save();
    return settlement;
  },
};

/** Development only: wipe the mock backend (all accounts and data on this device). */
export function resetMockServer() {
  db = emptyDb();
  save();
}
