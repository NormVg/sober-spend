import { z } from 'zod';

import { readInput } from '../../../lib/body';
import { addGroupMembers } from '../../../lib/membership';
import { requireUserId } from '../../../lib/session';

const Input = z.object({
  userIds: z.array(z.string()).min(1, 'Pick at least one person.'),
});

/** POST /api/groups/:id/members — add people you're connected to straight into a group. */
export default defineEventHandler(async (event) => {
  const me = await requireUserId(event);
  const { userIds } = await readInput(event, Input);
  return addGroupMembers(me, getRouterParam(event, 'id') ?? '', userIds);
});
