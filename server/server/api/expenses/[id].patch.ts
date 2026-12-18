import { editExpense, ExpenseInput } from '../../lib/actions';
import { readInput, routeId } from '../../lib/body';
import { limit } from '../../lib/rate-limit';
import { requireUserId } from '../../lib/session';

/** PATCH /api/expenses/:id — change an expense; only the person who added it can. */
export default defineEventHandler(async (event) => {
  const me = await requireUserId(event);
  const id = routeId(event, 'That expense is already gone.');
  const input = await readInput(event, ExpenseInput);
  await limit('write', me, event);
  return editExpense(me, id, input);
});
