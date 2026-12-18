import { routeId } from '../../lib/body';
import { limit } from '../../lib/rate-limit';
import { requireUserId } from '../../lib/session';
import { removeWish, WISH_GONE } from '../../lib/wishlist';

/** DELETE /api/wishlist/:id — take something off my wishlist (removed, or bought). */
export default defineEventHandler(async (event) => {
  const me = await requireUserId(event);
  const id = routeId(event, WISH_GONE);
  await limit('write', me, event);
  await removeWish(me, id);
  setResponseStatus(event, 204);
  return null;
});
