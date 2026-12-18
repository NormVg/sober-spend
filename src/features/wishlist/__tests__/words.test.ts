import type { Expense, Ledger } from '@/domain/types';

import { budgetLeft, fitWords, thingsCount, wishlistDetail } from '../words';

jest.mock('@/global.css', () => ({}));
jest.mock('expo-sqlite/kv-store', () => ({
  __esModule: true,
  default: { getItemSync: () => null, setItemSync: jest.fn(), removeItemSync: jest.fn() },
}));

const item = (priceMinor: number | null) => ({
  id: `wish_${Math.random()}`,
  name: 'Thing',
  priceMinor,
  link: null,
  createdAt: '2026-12-01T10:00:00.000Z',
});

describe('wishlist words', () => {
  it('counts things', () => {
    expect(thingsCount(1)).toBe('1 thing');
    expect(thingsCount(3)).toBe('3 things');
  });

  it('describes the list for the You row', () => {
    expect(wishlistDetail([], 'INR')).toBe('Things to buy later');
    expect(wishlistDetail([item(2_500_000), item(null), item(1_700_000)], 'INR')).toBe(
      '3 things · ₹42,000',
    );
    expect(wishlistDetail([item(null)], 'INR')).toBe('1 thing');
  });

  it('says whether a price fits this month', () => {
    expect(fitWords({ fits: true }, 'INR')).toEqual({ text: 'fits this month', color: 'owed' });
    expect(fitWords({ fits: false, shortMinor: 210_000 }, 'INR')).toEqual({
      text: '₹2,100 more than what’s left',
      color: 'muted',
    });
    expect(fitWords(null, 'INR')).toBeNull();
  });
});

describe('budgetLeft', () => {
  const now = new Date(2026, 11, 19, 12);
  const expense = (amountMinor: number, createdAt: Date): Expense => ({
    id: `e${amountMinor}`,
    description: '',
    amountMinor,
    category: 'food',
    paidBy: 'me',
    splits: [{ userId: 'me', shareMinor: amountMinor }],
    groupId: null,
    createdBy: 'me',
    createdAt: createdAt.toISOString(),
  });
  const ledger = (monthlyBudgetMinor: number | null): Ledger => ({
    me: { id: 'me', name: 'Asha', code: 'U-ASHA22', monthlyBudgetMinor },
    users: {},
    friendIds: [],
    directFriendIds: [],
    groups: [],
    // This month's ₹4,000 counts; last month's ₹900 doesn't.
    expenses: [expense(400_000, new Date(2026, 11, 5)), expense(90_000, new Date(2026, 10, 28))],
    settlements: [],
    joinRequests: [],
  });

  it('is the budget minus this month’s spending', () => {
    expect(budgetLeft(ledger(1_000_000), now)).toBe(600_000);
  });

  it('is null without a budget', () => {
    expect(budgetLeft(ledger(null), now)).toBeNull();
  });
});
