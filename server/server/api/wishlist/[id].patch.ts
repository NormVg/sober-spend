import { readInput, routeId } from '../../lib/body';
import { limit } from '../../lib/rate-limit';
import { requireUserId } from '../../lib/session';
import { editWish, WISH_GONE, WishChanges } from '../../lib/wishlist';

/** PATCH /api/wishlist/:id — change one of my wishlist items; any field alone. */
export default defineEventHandler(async (event) => {
  const me = await requireUserId(event);
  const id = routeId(event, WISH_GONE);
  const changes = await readInput(event, WishChanges);
  await limit('write', me, event);
  return editWish(me, id, changes);
});
