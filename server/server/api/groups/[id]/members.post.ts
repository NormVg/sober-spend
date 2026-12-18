import { z } from 'zod';

import { readInput, routeId } from '../../../lib/body';
import { MAX_PEOPLE } from '../../../lib/limits';
import { addGroupMembers } from '../../../lib/membership';
import { limit } from '../../../lib/rate-limit';
import { requireUserId } from '../../../lib/session';

const Input = z.object({
  userIds: z
    .array(z.string())
    .min(1, 'Pick at least one person.')
    .max(MAX_PEOPLE, `A group can have up to ${MAX_PEOPLE} people.`),
});

/** POST /api/groups/:id/members — add people you're connected to straight into a group. */
export default defineEventHandler(async (event) => {
  const me = await requireUserId(event);
  const id = routeId(event, 'You’re not in that group any more.');
  const { userIds } = await readInput(event, Input);
  await limit('write', me, event);
  return addGroupMembers(me, id, userIds);
});
