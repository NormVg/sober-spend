import {
  addDays,
  daysBetween,
  dueOn,
  dueToConfirm,
  firstRenewal,
  isDay,
  missedRenewals,
  monthlyCost,
  nextRenewal,
  renewalWords,
  yearlyCost,
} from '../subscriptions';
import type { Subscription } from '../types';

function sub(partial: Partial<Subscription> = {}): Subscription {
  return {
    id: 'sub_1',
    name: 'Netflix',
    amountMinor: 64900,
    category: 'fun',
    every: 'month',
    anchorDay: 3,
    nextOn: '2027-01-03',
    auto: true,
    paused: false,
    groupId: null,
    createdAt: '2026-12-03T10:00:00.000Z',
    ...partial,
  };
}

describe('nextRenewal', () => {
  it('moves a month on, keeping the day', () => {
    expect(nextRenewal('2027-01-03', 'month', 3)).toBe('2027-02-03');
    expect(nextRenewal('2026-12-15', 'month', 15)).toBe('2027-01-15');
  });

  it('clamps to the month’s last day and comes back to the anchor after', () => {
    expect(nextRenewal('2027-01-31', 'month', 31)).toBe('2027-02-28');
    expect(nextRenewal('2027-02-28', 'month', 31)).toBe('2027-03-31');
    expect(nextRenewal('2027-03-31', 'month', 31)).toBe('2027-04-30');
    expect(nextRenewal('2027-04-30', 'month', 31)).toBe('2027-05-31');
  });

  it('knows a leap February', () => {
    expect(nextRenewal('2028-01-30', 'month', 30)).toBe('2028-02-29');
    expect(nextRenewal('2028-02-29', 'month', 30)).toBe('2028-03-30');
  });

  it('moves a year on, across a leap year and back', () => {
    expect(nextRenewal('2027-02-28', 'year', 29)).toBe('2028-02-29');
    expect(nextRenewal('2028-02-29', 'year', 29)).toBe('2029-02-28');
    expect(nextRenewal('2026-12-19', 'year', 19)).toBe('2027-12-19');
  });

  it('starts one period from today on today’s day', () => {
    expect(firstRenewal('2026-12-19', 'month')).toBe('2027-01-19');
    expect(firstRenewal('2027-01-31', 'month')).toBe('2027-02-28');
    expect(firstRenewal('2026-12-19', 'year')).toBe('2027-12-19');
  });
});

describe('day helpers', () => {
  it('reads only real dates', () => {
    expect(isDay('2027-02-28')).toBe(true);
    expect(isDay('2027-02-29')).toBe(false);
    expect(isDay('2028-02-29')).toBe(true);
    expect(isDay('2027-1-3')).toBe(false);
  });

  it('counts days across months and years', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2027-03-01', -1)).toBe('2027-02-28');
    expect(daysBetween('2026-12-19', '2027-01-03')).toBe(15);
    expect(daysBetween('2027-01-03', '2026-12-31')).toBe(-3);
  });
});

describe('dueOn', () => {
  it('is the renewal date once it has come', () => {
    expect(dueOn(sub(), '2027-01-02')).toBeNull();
    expect(dueOn(sub(), '2027-01-03')).toBe('2027-01-03');
    expect(dueOn(sub(), '2027-01-09')).toBe('2027-01-03');
  });

  it('is never due while paused', () => {
    expect(dueOn(sub({ paused: true }), '2027-01-09')).toBeNull();
  });
});

describe('missedRenewals', () => {
  it('lists every renewal up to today, oldest first', () => {
    expect(missedRenewals(sub({ nextOn: '2026-10-31', anchorDay: 31 }), '2027-01-01')).toEqual([
      '2026-10-31',
      '2026-11-30',
      '2026-12-31',
    ]);
  });

  it('is empty before the renewal and while paused', () => {
    expect(missedRenewals(sub(), '2027-01-02')).toEqual([]);
    expect(missedRenewals(sub({ paused: true }), '2027-06-01')).toEqual([]);
  });

  it('stops at the cap', () => {
    const list = missedRenewals(sub({ nextOn: '2020-01-03' }), '2027-01-03');
    expect(list).toHaveLength(12);
    expect(list[0]).toBe('2020-01-03');
    expect(missedRenewals(sub({ nextOn: '2020-01-03' }), '2027-01-03', 2)).toEqual([
      '2020-01-03',
      '2020-02-03',
    ]);
  });

  it('counts yearly ones a year apart', () => {
    expect(
      missedRenewals(sub({ every: 'year', nextOn: '2025-02-28', anchorDay: 29 }), '2028-03-01'),
    ).toEqual(['2025-02-28', '2026-02-28', '2027-02-28', '2028-02-29']);
  });
});

describe('costs', () => {
  const subs = [
    sub({ amountMinor: 64900 }),
    sub({ amountMinor: 119_000, every: 'year' }),
    sub({ amountMinor: 50_000, paused: true }),
  ];

  it('spreads yearly ones over twelve months and skips paused ones', () => {
    // ₹649 + ₹1,190 / 12 (₹99.17) = ₹748.17
    expect(monthlyCost(subs)).toBe(64900 + 9917);
    expect(yearlyCost(subs)).toBe(64900 * 12 + 119_000);
    expect(monthlyCost([])).toBe(0);
  });
});

describe('renewalWords', () => {
  it('says when it renews, or how long ago it did', () => {
    expect(renewalWords('2027-01-03', '2026-12-19')).toBe('renews 3 Jan 2027');
    expect(renewalWords('2026-12-25', '2026-12-19')).toBe('renews 25 Dec');
    expect(renewalWords('2026-12-20', '2026-12-19')).toBe('renews tomorrow');
    expect(renewalWords('2026-12-19', '2026-12-19')).toBe('renewed today');
    expect(renewalWords('2026-12-18', '2026-12-19')).toBe('renewed yesterday');
    expect(renewalWords('2026-12-16', '2026-12-19')).toBe('renewed 3 days ago');
  });
});

describe('dueToConfirm', () => {
  it('lists only due “Ask me first” ones that aren’t paused, oldest first', () => {
    const list = dueToConfirm(
      [
        sub({ id: 'a', auto: true, nextOn: '2026-12-01' }),
        sub({ id: 'b', auto: false, nextOn: '2026-12-19' }),
        sub({ id: 'c', auto: false, nextOn: '2026-12-10' }),
        sub({ id: 'd', auto: false, nextOn: '2026-12-20' }),
        sub({ id: 'e', auto: false, nextOn: '2026-12-01', paused: true }),
      ],
      '2026-12-19',
    );
    expect(list.map((s) => s.id)).toEqual(['c', 'b']);
  });
});
