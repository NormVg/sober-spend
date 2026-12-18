import { routeId } from '../../../../lib/body';
import { acceptJoinRequest } from '../../../../lib/membership';
import { limit } from '../../../../lib/rate-limit';
import { requireUserId } from '../../../../lib/session';

/** POST /api/groups/:id/requests/:userId — let someone who asked into the group. */
export default defineEventHandler(async (event) => {
  const me = await requireUserId(event);
  const id = routeId(event, 'You’re not in that group anymore.');
  const userId = routeId(event, 'That request isn’t waiting anymore.', 'userId');
  await limit('write', me, event);
  return acceptJoinRequest(me, id, userId);
});
