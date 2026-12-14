import { editExpense, ExpenseInput } from '../../lib/actions';
import { readInput } from '../../lib/body';
import { requireUserId } from '../../lib/session';

/** PATCH /api/expenses/:id — change an expense; only the person who added it can. */
export default defineEventHandler(async (event) => {
  const me = await requireUserId(event);
  const input = await readInput(event, ExpenseInput);
  return editExpense(me, getRouterParam(event, 'id') ?? '', input);
});
