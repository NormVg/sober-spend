import type { Ledger } from '@/domain/types';

/**
 * A brand-new account: nothing on the tab, no friends, no groups. Anyone with history
 * already knows the app, so setup never opens for them.
 */
export function needsSetup(ledger: Pick<Ledger, 'expenses' | 'friendIds' | 'groups'>): boolean {
  return (
    ledger.expenses.length === 0 && ledger.friendIds.length === 0 && ledger.groups.length === 0
  );
}
