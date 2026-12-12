import { eq } from 'drizzle-orm';

import { db } from '../../db/client';
import { expense } from '../../db/schema';
import { apiError } from '../../lib/errors';
import { requireUserId } from '../../lib/session';

/** DELETE /api/expenses/:id — only the person who added it can delete it. */
export default defineEventHandler(async (event) => {
  const me = await requireUserId(event);
  const id = getRouterParam(event, 'id') ?? '';
  const [row] = await db
    .select({ createdBy: expense.createdBy })
    .from(expense)
    .where(eq(expense.id, id));
  if (!row) throw apiError('not_found', 'That expense is already gone.');
  if (row.createdBy !== me)
    throw apiError('forbidden', 'Only the person who added it can delete it.');
  await db.delete(expense).where(eq(expense.id, id)); // splits cascade
  setResponseStatus(event, 204);
  return null;
});
