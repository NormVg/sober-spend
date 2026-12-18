import { readInput } from '../lib/body';
import { limit } from '../lib/rate-limit';
import { requireUserId } from '../lib/session';
import { createSubscription, SubscriptionInput } from '../lib/subscriptions';

/** POST /api/subscriptions — add something that renews. Only you ever see it. */
export default defineEventHandler(async (event) => {
  const me = await requireUserId(event);
  const input = await readInput(event, SubscriptionInput);
  await limit('write', me, event);
  return createSubscription(me, input);
});
