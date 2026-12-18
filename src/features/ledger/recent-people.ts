import type { Expense, UserId } from '@/domain/types';

/**
 * Everyone you've shared an expense with, most recent first: whoever paid or had a share in
 * your latest expenses comes before people from older ones. You aren't in the list. People
 * you've never split with aren't either; lists put them after these, by name.
 */
export function recentPeople(expenses: readonly Expense[], me: UserId): UserId[] {
  const newestFirst = [...expenses].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const seen = new Set<UserId>();
  for (const e of newestFirst)
    for (const id of [e.paidBy, ...e.splits.map((s) => s.userId)]) if (id !== me) seen.add(id);
  return [...seen];
}
