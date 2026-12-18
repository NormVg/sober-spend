import { loadLedger } from '../lib/ledger';
import { requireUserId } from '../lib/session';
import { catchUpSubscriptions, todayFor } from '../lib/subscriptions';

/**
 * GET /api/ledger — everything the signed-in user can see, in one request. First it records
 * any subscription renewals that came while they were away (there is no cron). `today` is
 * their local date (`YYYY-MM-DD`), trusted within a day of the server's; otherwise India's.
 */
export default defineEventHandler(async (event) => {
  const me = await requireUserId(event);
  await catchUpSubscriptions(me, todayFor(getQuery(event).today));
  return loadLedger(me);
});
