import { deleteExpense } from '../../lib/actions';
import { requireUserId } from '../../lib/session';

/** DELETE /api/expenses/:id — only the person who added it can delete it. */
export default defineEventHandler(async (event) => {
  const me = await requireUserId(event);
  await deleteExpense(me, getRouterParam(event, 'id') ?? '');
  setResponseStatus(event, 204);
  return null;
});
