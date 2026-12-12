import { splitEqually } from '@/domain/balances';
import type { Category, Expense, Group, User, UserId } from '@/domain/types';
import { randomId } from '@/lib/id';

import type { MockDb } from './server';

/** Other people who "exist" on the mock backend, so friends and groups can be tried out. */
const DIRECTORY: User[] = [
  { id: 'usr_aman', name: 'Aman', code: 'U-AMAN01' },
  { id: 'usr_riya', name: 'Riya', code: 'U-RIYA02' },
  { id: 'usr_kabir', name: 'Kabir', code: 'U-KABIR3' },
  { id: 'usr_zoya', name: 'Zoya', code: 'U-ZOYA04' },
];

/** Codes that work in the mock backend. Shown on the scan screen in development. */
export const DEMO_CODES = { friend: 'U-KABIR3', group: 'G-FLAT4B' } as const;

const daysAgo = (n: number, hour = 13) => {
  const d = new Date();
  d.setDate(d.getDate() - n);
  d.setHours(hour, 0, 0, 0);
  return d.toISOString();
};

/** Gives a brand-new account a few friends, groups and expenses to look at. */
export function seedFor(db: MockDb, me: UserId) {
  for (const u of DIRECTORY) db.users[u.id] ??= u;

  const pair = (a: UserId, b: UserId) => [a, b].sort().join('|');
  db.friendships.push(pair(me, 'usr_aman'), pair(me, 'usr_riya'));
  if (!db.friendships.includes(pair('usr_kabir', 'usr_zoya')))
    db.friendships.push(pair('usr_kabir', 'usr_zoya'));

  const goa: Group = {
    id: randomId('grp'),
    name: 'Goa trip',
    memberIds: [me, 'usr_aman', 'usr_riya'],
    inviteCode: `G-GOA${Math.floor(100 + Math.random() * 900)}`,
    createdBy: me,
    createdAt: daysAgo(9),
  };
  db.groups.push(goa);

  if (!db.groups.some((g) => g.inviteCode === DEMO_CODES.group)) {
    const flat: Group = {
      id: 'grp_flat4b',
      name: 'Flat 4B',
      memberIds: ['usr_kabir', 'usr_zoya'],
      inviteCode: DEMO_CODES.group,
      createdBy: 'usr_kabir',
      createdAt: daysAgo(30),
    };
    db.groups.push(flat);
    db.expenses.push(
      make('Rent', 4800000, 'bills', 'usr_kabir', ['usr_kabir', 'usr_zoya'], flat.id, 12),
      make('Wifi', 99900, 'bills', 'usr_zoya', ['usr_kabir', 'usr_zoya'], flat.id, 6),
    );
  }

  db.expenses.push(
    make('Villa, 3 nights', 1440000, 'stay', 'usr_aman', goa.memberIds, goa.id, 8),
    make('Scooters', 180000, 'travel', me, goa.memberIds, goa.id, 7),
    make('Dinner at Gunpowder', 320000, 'food', 'usr_riya', goa.memberIds, goa.id, 7),
    make('Movie tickets', 60000, 'fun', me, [me, 'usr_aman'], null, 3),
    make('Auto home', 25000, 'travel', 'usr_riya', [me, 'usr_riya'], null, 2),
    make('Groceries', 114400, 'food', me, [me], null, 1),
    make('Coffee', 3000, 'food', me, [me], null, 0),
  );

  function make(
    description: string,
    amountMinor: number,
    category: Category,
    paidBy: UserId,
    participants: UserId[],
    groupId: string | null,
    ago: number,
  ): Expense {
    return {
      id: randomId('exp'),
      description,
      amountMinor,
      category,
      paidBy,
      splits: splitEqually(amountMinor, participants),
      groupId,
      createdBy: paidBy,
      createdAt: daysAgo(ago),
    };
  }
}
