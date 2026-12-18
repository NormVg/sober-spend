import { routeId } from '../../../lib/body';
import { limit } from '../../../lib/rate-limit';
import { requireUserId } from '../../../lib/session';
import { recordRenewal, todayFor } from '../../../lib/subscriptions';

/** POST /api/subscriptions/:id/record — "Add it": records the next renewal and moves on. */
export default defineEventHandler(async (event) => {
  const me = await requireUserId(event);
  const id = routeId(event, 'That subscription is already gone.');
  await limit('write', me, event);
  return recordRenewal(me, id, todayFor(getQuery(event).today));
});
