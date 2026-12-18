import { SettlementInput, settleUp } from '../lib/actions';
import { readInput } from '../lib/body';
import { limit } from '../lib/rate-limit';
import { requireUserId } from '../lib/session';

/** POST /api/settlements — record a repayment between you and a friend. */
export default defineEventHandler(async (event) => {
  const me = await requireUserId(event);
  const input = await readInput(event, SettlementInput);
  await limit('write', me, event);
  return settleUp(me, input);
});
