import { routeId } from '../../../lib/body';
import { limit } from '../../../lib/rate-limit';
import { requireUserId } from '../../../lib/session';
import { skipRenewal } from '../../../lib/subscriptions';

/** POST /api/subscriptions/:id/skip — moves on to the next renewal without recording this one. */
export default defineEventHandler(async (event) => {
  const me = await requireUserId(event);
  const id = routeId(event, 'That subscription is already gone.');
  await limit('write', me, event);
  return skipRenewal(me, id);
});
