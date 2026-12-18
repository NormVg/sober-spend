import { deleteExpense } from '../../lib/actions';
import { routeId } from '../../lib/body';
import { limit } from '../../lib/rate-limit';
import { requireUserId } from '../../lib/session';

/** DELETE /api/expenses/:id — only the person who added it can delete it. */
export default defineEventHandler(async (event) => {
  const me = await requireUserId(event);
  const id = routeId(event, 'That expense is already gone.');
  await limit('write', me, event);
  await deleteExpense(me, id);
  setResponseStatus(event, 204);
  return null;
});
