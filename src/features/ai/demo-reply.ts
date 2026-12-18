import type { PersonBalance } from '@/domain/views';
import type { CurrencyCode } from '@/features/settings/currency';
import { formatMoney } from '@/lib/money';

/**
 * What the AI would answer to "Who owes me?", from your real balances: the page's demo
 * shows your own numbers, not a made-up example.
 */
export function demoReply(people: PersonBalance[], code: CurrencyCode): string {
  const first = (name: string) => name.trim().split(/\s+/)[0] || name;
  const owing = people
    .filter((p) => p.balanceMinor > 0)
    .sort((a, b) => b.balanceMinor - a.balanceMinor);
  if (owing.length > 0) {
    const [top, next] = owing;
    const lead = `${first(top.user.name)} owes you ${formatMoney(top.balanceMinor, code)}`;
    const more =
      owing.length === 2
        ? ` and ${first(next.user.name)} ${formatMoney(next.balanceMinor, code)}`
        : owing.length > 2
          ? `, ${first(next.user.name)} ${formatMoney(next.balanceMinor, code)}, and ${owing.length - 2} more`
          : '';
    return `${lead}${more}. Want me to write ${owing.length === 1 ? 'a reminder' : 'them a reminder'}?`;
  }
  const owed = people
    .filter((p) => p.balanceMinor < 0)
    .sort((a, b) => a.balanceMinor - b.balanceMinor);
  if (owed.length > 0) {
    const top = owed[0];
    return `No one owes you right now. You owe ${first(top.user.name)} ${formatMoney(-top.balanceMinor, code)}. Want me to record it when you pay?`;
  }
  return 'You’re settled up with everyone. Nothing to chase.';
}
