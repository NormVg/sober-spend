import { budgetStatus, type SpendingBreakdown } from '@/domain/insights';

import { budgetAmounts, budgetLabel, budgetWords, comparisonWords, wholeMoney } from '../words';

jest.mock('@/global.css', () => ({}));
jest.mock('expo-sqlite/kv-store', () => ({
  __esModule: true,
  default: { getItemSync: () => null, setItemSync: jest.fn(), removeItemSync: jest.fn() },
}));

const breakdown = (
  totalMinor: number,
  previousTotalMinor: number | null,
  changes: SpendingBreakdown['changes'] = [],
): SpendingBreakdown => ({
  totalMinor,
  count: 1,
  rows: [],
  top: null,
  previousTotalMinor,
  changes,
});

describe('budget words', () => {
  it('rounds sentences to whole rupees but never down to ₹0', () => {
    expect(wholeMoney(374011, 'INR')).toBe('₹3,740');
    expect(wholeMoney(30, 'INR')).toBe('₹0.30');
  });

  it('under budget: what is left and what that allows a day', () => {
    // ₹4,000 of ₹10,000 by the 18th of 31: on pace, ₹6,000 over 14 days.
    const s = budgetStatus(400000, 1000000, 18, 31);
    expect(budgetWords(s, 'INR', '31 Dec')).toEqual({
      line: '₹6,000 left · ₹428 a day',
      color: 'muted',
    });
    expect(budgetAmounts(s, 'INR')).toBe('₹4,000 of ₹10,000');
  });

  it('the last day says what is left today', () => {
    const s = budgetStatus(400000, 1000000, 31, 31);
    expect(budgetWords(s, 'INR', '31 Dec').line).toBe('₹6,000 left today');
  });

  it('spending fast: where it lands at this rate', () => {
    const s = budgetStatus(618911, 1000000, 18, 31);
    expect(s.state).toBe('edge');
    expect(budgetWords(s, 'INR', '31 Dec')).toEqual({
      line: 'Spending fast: ₹10,659 by 31 Dec at this rate',
      color: 'text',
    });
  });

  it('over budget, in coral', () => {
    const s = budgetStatus(1119000, 1000000, 20, 31);
    expect(budgetWords(s, 'INR', '31 Dec')).toEqual({ line: '₹1,190 over budget', color: 'owe' });
    expect(budgetLabel(s, 'INR', '31 Dec')).toBe('Budget ₹10,000, spent ₹11,190, ₹1,190 over');
  });

  it('exactly used up', () => {
    const s = budgetStatus(1000000, 1000000, 20, 31);
    expect(budgetWords(s, 'INR', '31 Dec').line).toBe('₹10,000 budget used up');
  });
});

describe('comparison words', () => {
  it('compares with the same days of last month while the month runs', () => {
    expect(
      comparisonWords(
        breakdown(500000, 380000, [{ category: 'food', deltaMinor: 80000 }]),
        'INR',
        'November',
        true,
        false,
      ),
    ).toEqual([
      '₹1,200 more than by this day in November',
      'Food: ₹800 more than by this day in November',
    ]);
  });

  it('compares a finished month with all of the month before', () => {
    expect(
      comparisonWords(
        breakdown(300000, 400000, [{ category: 'fun', deltaMinor: -100000 }]),
        'INR',
        'November',
        false,
        false,
      ),
    ).toEqual(['₹1,000 less than November', 'Fun: ₹1,000 less than November']);
  });

  it('first month, nothing last month, nothing to compare', () => {
    expect(comparisonWords(breakdown(5000, 0), 'INR', 'November', true, true)).toEqual([
      'First month here: nothing to compare yet',
    ]);
    expect(comparisonWords(breakdown(5000, 0), 'INR', 'November', true, false)).toEqual([
      'Nothing spent by this day in November',
    ]);
    expect(comparisonWords(breakdown(5000, 0), 'INR', 'November', false, false)).toEqual([
      'Nothing spent in November',
    ]);
    expect(comparisonWords(breakdown(5000, null), 'INR', 'November', true, false)).toEqual([]);
  });
});
