import type { Expense } from '@/domain/types';

import { recentPeople } from '../recent-people';

const expense = (id: string, createdAt: string, paidBy: string, people: string[]): Expense => ({
  id,
  description: '',
  amountMinor: 100 * people.length,
  category: 'food',
  paidBy,
  splits: people.map((userId) => ({ userId, shareMinor: 100 })),
  groupId: null,
  createdBy: paidBy,
  createdAt,
});

describe('recentPeople', () => {
  it('puts people from the newest expenses first, once each, without you', () => {
    const expenses = [
      expense('a', '2026-01-01T10:00:00.000Z', 'me', ['me', 'riya', 'arjun']),
      expense('b', '2026-03-01T10:00:00.000Z', 'kabir', ['me', 'kabir']),
      expense('c', '2026-02-01T10:00:00.000Z', 'me', ['me', 'arjun']),
    ];
    expect(recentPeople(expenses, 'me')).toEqual(['kabir', 'arjun', 'riya']);
  });

  it('is empty for personal expenses only', () => {
    expect(recentPeople([expense('a', '2026-01-01T10:00:00.000Z', 'me', ['me'])], 'me')).toEqual(
      [],
    );
  });
});
