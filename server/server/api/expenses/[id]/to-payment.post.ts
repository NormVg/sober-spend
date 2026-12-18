import { expenseToPayment } from '../../../lib/actions';
import { routeId } from '../../../lib/body';
import { limit } from '../../../lib/rate-limit';
import { requireUserId } from '../../../lib/session';

/**
 * POST /api/expenses/:id/to-payment — an expense that was really money changing hands (a
 * loan, a repayment) becomes money given, in one transaction. Only the person who added it.
 */
export default defineEventHandler(async (event) => {
  const me = await requireUserId(event);
  const id = routeId(event, 'That expense is already gone.');
  await limit('write', me, event);
  return expenseToPayment(me, id);
});
