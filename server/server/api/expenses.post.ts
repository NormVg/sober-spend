import { addExpense, ExpenseInput } from '../lib/actions';
import { readInput } from '../lib/body';
import { limit } from '../lib/rate-limit';
import { requireUserId } from '../lib/session';

/** POST /api/expenses — add an expense; shares always add up to the amount. */
export default defineEventHandler(async (event) => {
  const me = await requireUserId(event);
  const input = await readInput(event, ExpenseInput);
  await limit('write', me, event);
  return addExpense(me, input);
});
