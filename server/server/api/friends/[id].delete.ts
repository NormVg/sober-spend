import { removeFriend } from '../../lib/membership';
import { requireUserId } from '../../lib/session';

/** DELETE /api/friends/:id — remove a direct friend, once what's between you is settled. */
export default defineEventHandler(async (event) => {
  const me = await requireUserId(event);
  await removeFriend(me, getRouterParam(event, 'id') ?? '');
  setResponseStatus(event, 204);
  return null;
});
