import { listWishlist } from '../lib/wishlist';
import { requireUserId } from '../lib/session';

/** GET /api/wishlist — the things I want to buy later, newest first. Only ever mine. */
export default defineEventHandler(async (event) => {
  const me = await requireUserId(event);
  return listWishlist(me);
});
