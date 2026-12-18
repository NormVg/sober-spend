import { readInput, routeId } from '../../lib/body';
import { limit } from '../../lib/rate-limit';
import { requireUserId } from '../../lib/session';
import { SubscriptionPatch, updateSubscription } from '../../lib/subscriptions';

/** PATCH /api/subscriptions/:id — change any field of one of yours, pause or resume it. */
export default defineEventHandler(async (event) => {
  const me = await requireUserId(event);
  const id = routeId(event, 'That subscription is already gone.');
  const input = await readInput(event, SubscriptionPatch);
  await limit('write', me, event);
  return updateSubscription(me, id, input);
});
