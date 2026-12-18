import { routeId } from '../../lib/body';
import { removeFriend } from '../../lib/membership';
import { requireUserId } from '../../lib/session';

/** DELETE /api/friends/:id — remove a direct friend, once what's between you is settled. */
export default defineEventHandler(async (event) => {
  const me = await requireUserId(event);
  await removeFriend(me, routeId(event, 'They’re not in your friends any more.'));
  setResponseStatus(event, 204);
  return null;
});
