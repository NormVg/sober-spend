import { routeId } from '../../lib/body';
import { limit } from '../../lib/rate-limit';
import { requireUserId } from '../../lib/session';
import { deleteSubscription } from '../../lib/subscriptions';

/** DELETE /api/subscriptions/:id — stop tracking it. Expenses it recorded stay. */
export default defineEventHandler(async (event) => {
  const me = await requireUserId(event);
  const id = routeId(event, 'That subscription is already gone.');
  await limit('write', me, event);
  await deleteSubscription(me, id);
  setResponseStatus(event, 204);
  return null;
});
