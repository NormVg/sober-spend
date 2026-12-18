import type { PersonBalance } from '@/domain/views';

import { demoReply } from '../demo-reply';

jest.mock('expo-sqlite/kv-store', () => ({
  __esModule: true,
  default: { getItemSync: () => null, setItemSync: jest.fn(), removeItemSync: jest.fn() },
}));

const person = (name: string, balanceMinor: number): PersonBalance => ({
  user: { id: name, name, code: `U-${name}` },
  balanceMinor,
  byGroup: new Map(),
});

describe('demoReply', () => {
  it('names the biggest debts first, by first name', () => {
    expect(demoReply([person('Ankit Rao', 45000), person('Piyush Jain', 120000)], 'INR')).toBe(
      'Piyush owes you ₹1,200 and Ankit ₹450. Want me to write them a reminder?',
    );
  });

  it('counts the rest when more than two owe you', () => {
    const reply = demoReply(
      [person('A', 300), person('B', 200), person('C', 100), person('D', -50)],
      'INR',
    );
    expect(reply).toMatch(/^A owes you ₹3, B ₹2, and 1 more\./);
  });

  it('says what you owe when no one owes you', () => {
    expect(demoReply([person('Piyush', -60000)], 'INR')).toBe(
      'No one owes you right now. You owe Piyush ₹600. Want me to record it when you pay?',
    );
  });

  it('is calm when everything is settled', () => {
    expect(demoReply([person('Piyush', 0)], 'INR')).toBe(
      'You’re settled up with everyone. Nothing to chase.',
    );
    expect(demoReply([], 'INR')).toBe('You’re settled up with everyone. Nothing to chase.');
  });
});
