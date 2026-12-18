import { Colors } from '@/constants/theme';
import { CATEGORIES } from '@/domain/types';

import { balanceWords, groupWords, paymentWords } from '../balance-words';
import { CATEGORY_META, tint } from '../categories';

// The theme pulls in the web stylesheet, which Jest cannot read and the colors do not need.
jest.mock('@/global.css', () => ({}));

describe('what a balance means, in words and color', () => {
  it('says they owe you, in the owed color, when the balance is positive', () => {
    expect(balanceWords(1)).toEqual({ phrase: 'owes you', color: 'owed' });
  });

  it('says you owe, in the owe color, when the balance is negative', () => {
    expect(balanceWords(-1)).toEqual({ phrase: 'you owe', color: 'owe' });
  });

  it('never highlights a zero balance', () => {
    expect(balanceWords(0)).toEqual({ phrase: 'settled up', color: 'settled' });
  });

  it('words a group position from my side', () => {
    expect(groupWords(500)).toEqual({ phrase: 'you get back', color: 'owed' });
    expect(groupWords(-500)).toEqual({ phrase: 'you owe', color: 'owe' });
    expect(groupWords(0)).toEqual({ phrase: 'settled up', color: 'settled' });
  });
});

describe('expense kinds', () => {
  it('gives every kind a label, icon and its own color', () => {
    expect(Object.keys(CATEGORY_META).sort()).toEqual([...CATEGORIES].sort());
    const colors = CATEGORIES.map((c) => CATEGORY_META[c].color.toLowerCase());
    expect(new Set(colors).size).toBe(CATEGORIES.length);
    for (const c of CATEGORIES) {
      expect(CATEGORY_META[c].label).toBeTruthy();
      expect(CATEGORY_META[c].icon).toBeTruthy();
    }
  });

  it('keeps kind colors apart from the money colors', () => {
    const money = [Colors.owed, Colors.owe].map((c) => c.toLowerCase());
    for (const c of CATEGORIES) expect(money).not.toContain(CATEGORY_META[c].color.toLowerCase());
  });

  it('tints a color by adding an alpha byte', () => {
    expect(tint('#FFB36B')).toBe('#FFB36B29');
    expect(tint('#FFB36B', 0)).toBe('#FFB36B00');
    expect(tint('#FFB36B', 1)).toBe('#FFB36Bff');
    expect(tint('#FFB36B', 0.02)).toBe('#FFB36B05');
  });
});

describe('money given, in words', () => {
  const nameOf = (id: string) => ({ me: 'You', p: 'Piyush', r: 'Riya' })[id] ?? 'Someone';

  it('reads from my side, in the color of what it did to the balance', () => {
    expect(paymentWords({ fromId: 'me', toId: 'p' }, 'me', nameOf)).toEqual({
      title: 'You gave Piyush',
      color: 'owed',
    });
    expect(paymentWords({ fromId: 'p', toId: 'me' }, 'me', nameOf)).toEqual({
      title: 'Piyush gave you',
      color: 'owe',
    });
  });

  it('names both people when it’s between two others', () => {
    expect(paymentWords({ fromId: 'p', toId: 'r' }, 'me', nameOf).title).toBe('Piyush gave Riya');
  });
});
