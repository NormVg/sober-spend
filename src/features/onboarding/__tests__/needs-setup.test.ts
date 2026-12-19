import type { Ledger } from '@/domain/types';

import { needsSetup } from '../needs-setup';

const empty = { expenses: [], friendIds: [], groups: [] } as Pick<
  Ledger,
  'expenses' | 'friendIds' | 'groups'
>;

describe('needsSetup', () => {
  it('opens for a brand-new account', () => {
    expect(needsSetup(empty)).toBe(true);
  });

  it('never opens once there is history', () => {
    expect(needsSetup({ ...empty, friendIds: ['u1'] })).toBe(false);
    expect(needsSetup({ ...empty, groups: [{} as Ledger['groups'][number]] })).toBe(false);
    expect(needsSetup({ ...empty, expenses: [{} as Ledger['expenses'][number]] })).toBe(false);
  });
});
