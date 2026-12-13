import { SettlementInput, settleUp } from '../lib/actions';
import { readInput } from '../lib/body';
import { requireUserId } from '../lib/session';

/** POST /api/settlements — record a repayment between you and a friend. */
export default defineEventHandler(async (event) => {
  const me = await requireUserId(event);
  return settleUp(me, await readInput(event, SettlementInput));
});
