import { leaveGroup } from '../../../lib/membership';
import { requireUserId } from '../../../lib/session';

/** POST /api/groups/:id/leave — leave a group once your balance in it is zero. */
export default defineEventHandler(async (event) => {
  const me = await requireUserId(event);
  return leaveGroup(me, getRouterParam(event, 'id') ?? '');
});
