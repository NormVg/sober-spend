import { loadLedger } from '../lib/ledger';
import { requireUserId } from '../lib/session';

/** GET /api/ledger — everything the signed-in user can see, in one request. */
export default defineEventHandler(async (event) => loadLedger(await requireUserId(event)));
