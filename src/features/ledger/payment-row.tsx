import { LedgerRow } from '@/components/ledger-row';
import type { Ledger, Settlement } from '@/domain/types';
import { formatDay } from '@/lib/dates';

import { paymentWords } from './balance-words';
import { firstName } from './derive';

/**
 * Money given between two people as a ledger line: "You gave Piyush" / "Piyush gave you", the
 * note as the caption when there is one, and the amount. Not spending, so no kind mark.
 */
export function PaymentRow({
  payment,
  ledger,
  showDate = false,
  index,
}: {
  payment: Settlement;
  ledger: Ledger;
  showDate?: boolean;
  index?: number;
}) {
  const me = ledger.me.id;
  const words = paymentWords(payment, me, (id) => firstName(ledger.users[id], me));
  const group = payment.groupId ? ledger.groups.find((g) => g.id === payment.groupId) : null;
  const meta = [payment.note, group?.name, showDate ? formatDay(payment.createdAt) : null]
    .filter(Boolean)
    .join(' · ');
  return (
    <LedgerRow
      minor={payment.amountMinor}
      title={words.title}
      meta={meta || 'Money given'}
      note={{
        text: payment.fromId === me ? 'you gave' : payment.toId === me ? 'you got' : 'payment',
        color: words.color,
      }}
      index={index}
    />
  );
}
