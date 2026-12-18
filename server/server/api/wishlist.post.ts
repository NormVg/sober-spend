import { readInput } from '../lib/body';
import { limit } from '../lib/rate-limit';
import { requireUserId } from '../lib/session';
import { addWish, WishInput } from '../lib/wishlist';

/** POST /api/wishlist — add something to my wishlist: a name, and a price and link if known. */
export default defineEventHandler(async (event) => {
  const me = await requireUserId(event);
  const input = await readInput(event, WishInput);
  await limit('write', me, event);
  return addWish(me, input);
});
