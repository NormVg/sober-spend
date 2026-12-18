import { splitEqually } from '../balances';
import { expenseName, isPersonal, type Expense, type Ledger, type User } from '../types';
import {
  firstName,
  groupSummary,
  impactOf,
  moneyGivenShape,
  peopleBalances,
  sharedExpenses,
  totals,
} from '../views';

const user = (id: string, name: string): User => ({ id, name, code: `U-${id.toUpperCase()}1` });

let seq = 0;
function expense(partial: Partial<Expense> & Pick<Expense, 'amountMinor' | 'paidBy'>): Expense {
  return {
    id: `e${seq++}`,
    description: 'test',
    category: 'food',
    groupId: null,
    createdBy: partial.paidBy,
    createdAt: '2026-12-10T10:00:00.000Z',
    splits: splitEqually(partial.amountMinor, [partial.paidBy]),
    ...partial,
  };
}

/** Me with Aman (friend), Riya (Goa trip) and Zoya (friend, nothing shared yet). */
function ledger(partial: Partial<Ledger> = {}): Ledger {
  const users = {
    me: user('me', 'Vishnu M'),
    aman: user('aman', 'Aman Gupta'),
    riya: user('riya', 'Riya Sharma'),
    zoya: user('zoya', 'Zoya Khan'),
  };
  return {
    me: users.me,
    users,
    friendIds: ['aman', 'riya', 'zoya'],
    directFriendIds: ['aman', 'zoya'],
    groups: [
      {
        id: 'goa',
        name: 'Goa trip',
        memberIds: ['me', 'aman', 'riya'],
        inviteCode: 'G-GOA1',
        createdBy: 'me',
        createdAt: '2026-12-01T00:00:00.000Z',
        askBeforeJoin: false,
      },
    ],
    joinRequests: [],
    expenses: [],
    settlements: [],
    ...partial,
  };
}

describe('people balances (the People tab)', () => {
  it('gives one balance per person across every group and direct expense', () => {
    const l = ledger({
      expenses: [
        expense({
          amountMinor: 3000,
          paidBy: 'me',
          groupId: 'goa',
          splits: splitEqually(3000, ['me', 'aman', 'riya']),
        }),
        expense({ amountMinor: 600, paidBy: 'aman', splits: splitEqually(600, ['me', 'aman']) }),
      ],
      settlements: [
        { id: 's1', fromId: 'riya', toId: 'me', amountMinor: 400, groupId: null, createdAt: '' },
      ],
    });
    const by = Object.fromEntries(peopleBalances(l).map((p) => [p.user.id, p.balanceMinor]));
    expect(by).toEqual({ aman: 1000 - 300, riya: 1000 - 400, zoya: 0 });
  });

  it('lists the biggest balance first, whichever way it goes, then by name', () => {
    const l = ledger({
      expenses: [
        expense({ amountMinor: 1000, paidBy: 'me', splits: splitEqually(1000, ['me', 'aman']) }),
        expense({ amountMinor: 4000, paidBy: 'riya', splits: splitEqually(4000, ['me', 'riya']) }),
      ],
    });
    expect(peopleBalances(l).map((p) => [p.user.id, p.balanceMinor])).toEqual([
      ['riya', -2000],
      ['aman', 500],
      ['zoya', 0],
    ]);
  });

  it('orders settled people alphabetically', () => {
    expect(peopleBalances(ledger()).map((p) => p.user.name)).toEqual([
      'Aman Gupta',
      'Riya Sharma',
      'Zoya Khan',
    ]);
  });

  it('skips a connection whose profile did not come with the ledger', () => {
    const l = ledger({ friendIds: ['aman', 'ghost'] });
    expect(peopleBalances(l).map((p) => p.user.id)).toEqual(['aman']);
  });
});

describe('totals across people', () => {
  it('adds what is owed to me and what I owe separately, and nets them', () => {
    const people = [
      { user: user('a', 'A'), balanceMinor: 1500, byGroup: new Map() },
      { user: user('b', 'B'), balanceMinor: -400, byGroup: new Map() },
      { user: user('c', 'C'), balanceMinor: 0, byGroup: new Map() },
      { user: user('d', 'D'), balanceMinor: 1, byGroup: new Map() },
    ];
    expect(totals(people)).toEqual({ owedToMe: 1501, iOwe: 400, net: 1101 });
  });

  it('is all zero with nobody', () => {
    expect(totals([])).toEqual({ owedToMe: 0, iOwe: 0, net: 0 });
  });
});

describe('group summary', () => {
  it('counts only this group’s expenses and payments', () => {
    const inGoa = expense({
      amountMinor: 3000,
      paidBy: 'riya',
      groupId: 'goa',
      splits: splitEqually(3000, ['me', 'aman', 'riya']),
    });
    const direct = expense({ amountMinor: 999, paidBy: 'me' });
    const l = ledger({
      expenses: [inGoa, direct],
      settlements: [
        { id: 's1', fromId: 'me', toId: 'riya', amountMinor: 400, groupId: 'goa', createdAt: '' },
        { id: 's2', fromId: 'me', toId: 'riya', amountMinor: 600, groupId: null, createdAt: '' },
      ],
    });
    const summary = groupSummary(l, l.groups[0]!);
    expect(summary.expenses).toEqual([inGoa]);
    expect(summary.spentMinor).toBe(3000);
    expect(summary.myNet).toBe(-1000 + 400);
    expect([...summary.nets.values()].reduce((a, b) => a + b, 0)).toBe(0);
  });
});

describe('expenses shared with one person', () => {
  it('includes ones either of us paid or shared, across groups, and nothing else', () => {
    const together = expense({
      amountMinor: 900,
      paidBy: 'riya',
      groupId: 'goa',
      splits: splitEqually(900, ['me', 'aman', 'riya']),
    });
    const amanPaidForMe = expense({
      amountMinor: 500,
      paidBy: 'aman',
      splits: [{ userId: 'me', shareMinor: 500 }],
    });
    const onlyMe = expense({ amountMinor: 200, paidBy: 'me' });
    const onlyRiya = expense({
      amountMinor: 300,
      paidBy: 'me',
      splits: [{ userId: 'riya', shareMinor: 300 }],
    });
    const l = ledger({ expenses: [together, amanPaidForMe, onlyMe, onlyRiya] });
    expect(sharedExpenses(l, 'aman')).toEqual([together, amanPaidForMe]);
  });
});

describe('what an expense means for me', () => {
  it('says I lent the part others owe when I paid', () => {
    const e = expense({
      amountMinor: 1200,
      paidBy: 'me',
      splits: splitEqually(1200, ['me', 'aman']),
    });
    expect(impactOf(e, 'me')).toEqual({ kind: 'lent', amountMinor: 600 });
  });

  it('says I lent the whole amount when I paid but took no share', () => {
    const e = expense({
      amountMinor: 1200,
      paidBy: 'me',
      splits: [{ userId: 'aman', shareMinor: 1200 }],
    });
    expect(impactOf(e, 'me')).toEqual({ kind: 'lent', amountMinor: 1200 });
  });

  it('says I borrowed my share when someone else paid', () => {
    const e = expense({
      amountMinor: 1001,
      paidBy: 'aman',
      splits: splitEqually(1001, ['me', 'aman']),
    });
    expect(impactOf(e, 'me')).toEqual({ kind: 'borrowed', amountMinor: 501 });
  });

  it('calls it personal when I paid for only myself', () => {
    expect(impactOf(expense({ amountMinor: 450, paidBy: 'me' }), 'me')).toEqual({
      kind: 'personal',
    });
  });

  it('says I am not involved when I neither paid nor share it', () => {
    const e = expense({
      amountMinor: 900,
      paidBy: 'aman',
      splits: splitEqually(900, ['aman', 'riya']),
    });
    expect(impactOf(e, 'me')).toEqual({ kind: 'not_involved' });
  });
});

describe('names in sentences', () => {
  it('calls me “You” and others by their first name', () => {
    const users = ledger().users;
    expect(firstName(users.me, 'me')).toBe('You');
    expect(firstName(users.aman, 'me')).toBe('Aman');
  });

  it('says “Someone” for a person it does not know', () => {
    expect(firstName(undefined, 'me')).toBe('Someone');
  });
});

describe('personal expenses and their names', () => {
  it('is personal only outside groups, paid by the one person who shares it', () => {
    expect(isPersonal(expense({ amountMinor: 100, paidBy: 'me' }))).toBe(true);
    expect(isPersonal(expense({ amountMinor: 100, paidBy: 'me', groupId: 'goa' }))).toBe(false);
    expect(
      isPersonal(
        expense({ amountMinor: 100, paidBy: 'me', splits: [{ userId: 'aman', shareMinor: 100 }] }),
      ),
    ).toBe(false);
    expect(
      isPersonal(
        expense({ amountMinor: 100, paidBy: 'me', splits: splitEqually(100, ['me', 'aman']) }),
      ),
    ).toBe(false);
  });

  it('keeps what you typed, trimmed', () => {
    expect(expenseName('  Dinner at Toit ', 'food')).toBe('Dinner at Toit');
  });

  it('names an expense after its kind when you typed nothing', () => {
    expect(expenseName('', 'travel')).toBe('Travel');
    expect(expenseName('   ', 'bills')).toBe('Bills');
    expect(expenseName(undefined, 'other')).toBe('Expense');
  });
});

describe('an expense that was really money given', () => {
  const loan = (partial: Partial<Expense> = {}) =>
    expense({
      amountMinor: 300000,
      paidBy: 'aman',
      createdBy: 'me',
      splits: [{ userId: 'me', shareMinor: 300000 }],
      ...partial,
    });

  it('is money I got when the other paid it all for me', () => {
    expect(moneyGivenShape(loan(), 'me')).toBe('got');
  });

  it('is money I gave when I paid it all for the other', () => {
    expect(
      moneyGivenShape(
        loan({ paidBy: 'me', splits: [{ userId: 'aman', shareMinor: 300000 }] }),
        'me',
      ),
    ).toBe('gave');
    // A zero share for the payer is still the same shape.
    expect(
      moneyGivenShape(
        loan({
          paidBy: 'me',
          splits: [
            { userId: 'me', shareMinor: 0 },
            { userId: 'aman', shareMinor: 300000 },
          ],
        }),
        'me',
      ),
    ).toBe('gave');
  });

  it('is nothing for any other shape, or one I didn’t add', () => {
    expect(moneyGivenShape(loan({ createdBy: 'aman' }), 'me')).toBeNull();
    expect(
      moneyGivenShape(loan({ paidBy: 'me', splits: splitEqually(300000, ['me', 'aman']) }), 'me'),
    ).toBeNull();
    expect(
      moneyGivenShape(loan({ paidBy: 'me', splits: splitEqually(300000, ['aman', 'riya']) }), 'me'),
    ).toBeNull();
    expect(
      moneyGivenShape(loan({ paidBy: 'me', splits: [{ userId: 'me', shareMinor: 300000 }] }), 'me'),
    ).toBeNull();
    expect(
      moneyGivenShape(
        loan({ paidBy: 'aman', splits: [{ userId: 'riya', shareMinor: 300000 }] }),
        'me',
      ),
    ).toBeNull();
  });
});
