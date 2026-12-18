import { routeId } from '../../../../lib/body';
import { declineJoinRequest } from '../../../../lib/membership';
import { limit } from '../../../../lib/rate-limit';
import { requireUserId } from '../../../../lib/session';

/** DELETE /api/groups/:id/requests/:userId — turn a request down. The person isn't told. */
export default defineEventHandler(async (event) => {
  const me = await requireUserId(event);
  const id = routeId(event, 'You’re not in that group anymore.');
  const userId = routeId(event, 'That request isn’t waiting anymore.', 'userId');
  await limit('write', me, event);
  await declineJoinRequest(me, id, userId);
  setResponseStatus(event, 204);
  return null;
});
