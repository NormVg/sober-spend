import { addExpense, ExpenseInput } from '../lib/actions';
import { readInput } from '../lib/body';
import { requireUserId } from '../lib/session';

/** POST /api/expenses — add an expense; shares always add up to the amount. */
export default defineEventHandler(async (event) => {
  const me = await requireUserId(event);
  return addExpense(me, await readInput(event, ExpenseInput));
});
