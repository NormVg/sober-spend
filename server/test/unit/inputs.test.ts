import { describe, expect, it, vi } from 'vitest';

import { ExpenseInput, SettlementInput } from '../../server/lib/actions';

// The schemas are checked before anything touches the database, so the database is a stub.
vi.mock('../../server/db/client', () => ({ db: {}, sql: {} }));

const valid = {
  description: 'Dinner',
  amountMinor: 120000,
  category: 'food',
  paidBy: 'u_asha',
  participantIds: ['u_asha', 'u_bina'],
  groupId: null,
};

/** The message the app would show for this input, or null when it is accepted. */
function messageFor(schema: typeof ExpenseInput | typeof SettlementInput, input: unknown) {
  const result = schema.safeParse(input);
  return result.success ? null : (result.error.issues[0]?.message ?? '');
}

describe('expense input', () => {
  it('accepts a normal expense and tidies the description', () => {
    const parsed = ExpenseInput.parse({ ...valid, description: '  Dinner  ' });
    expect(parsed.description).toBe('Dinner');
  });

  it('allows leaving the description out', () => {
    const { description: _, ...rest } = valid;
    expect(ExpenseInput.parse(rest).description).toBe('');
  });

  it.each([
    [0, 'Enter an amount above zero.'],
    [-500, 'Enter an amount above zero.'],
    [10.5, 'Amounts are whole paise/cents.'],
    [1_000_000_001, 'That amount is too large.'],
  ])('refuses an amount of %d minor units: “%s”', (amountMinor, message) => {
    expect(messageFor(ExpenseInput, { ...valid, amountMinor })).toBe(message);
  });

  it('accepts the largest allowed amount, ₹1 crore', () => {
    expect(messageFor(ExpenseInput, { ...valid, amountMinor: 1_000_000_000 })).toBeNull();
  });

  it('refuses an expense split between nobody', () => {
    expect(messageFor(ExpenseInput, { ...valid, participantIds: [] })).toBe(
      'Pick who it’s split between.',
    );
  });

  it('refuses a split between more than 50 people', () => {
    const many = Array.from({ length: 51 }, (_, i) => `u_${i}`);
    expect(messageFor(ExpenseInput, { ...valid, participantIds: many })).toBe(
      'Split between up to 50 people.',
    );
    expect(messageFor(ExpenseInput, { ...valid, participantIds: many.slice(0, 50) })).toBeNull();
  });

  it('refuses a kind of expense the app does not have', () => {
    expect(messageFor(ExpenseInput, { ...valid, category: 'rent' })).toBe('Pick a kind.');
  });

  it('refuses a description over 120 characters', () => {
    expect(messageFor(ExpenseInput, { ...valid, description: 'x'.repeat(121) })).toBe(
      'Keep it under 120 characters.',
    );
  });

  it('refuses a negative or fractional exact amount', () => {
    expect(messageFor(ExpenseInput, { ...valid, fixedShares: { u_bina: -1 } })).toBe(
      'Each exact amount must be zero or more.',
    );
    expect(messageFor(ExpenseInput, { ...valid, fixedShares: { u_bina: 0.5 } })).toBe(
      'Amounts are whole paise/cents.',
    );
  });

  it('accepts an exact amount of zero (someone who had nothing)', () => {
    expect(messageFor(ExpenseInput, { ...valid, fixedShares: { u_bina: 0 } })).toBeNull();
  });
});

describe('settlement input', () => {
  const settle = { withUserId: 'u_bina', amountMinor: 50000, direction: 'i_paid' };

  it('accepts either direction', () => {
    expect(messageFor(SettlementInput, settle)).toBeNull();
    expect(messageFor(SettlementInput, { ...settle, direction: 'they_paid' })).toBeNull();
  });

  it('refuses an unknown direction and a zero amount', () => {
    expect(messageFor(SettlementInput, { ...settle, direction: 'sideways' })).not.toBeNull();
    expect(messageFor(SettlementInput, { ...settle, amountMinor: 0 })).toBe(
      'Enter an amount above zero.',
    );
  });
});
