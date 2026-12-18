import { z } from 'zod';

import { readInput, routeId } from '../../lib/body';
import { setAskBeforeJoin } from '../../lib/membership';
import { limit } from '../../lib/rate-limit';
import { requireUserId } from '../../lib/session';

const Input = z.object({
  askBeforeJoin: z.boolean({ error: 'Choose whether the group asks before people join.' }),
});

/**
 * PATCH /api/groups/:id — whether new people need someone to let them in. Only the person
 * who made the group changes it; once they're gone from it, anyone in it may.
 */
export default defineEventHandler(async (event) => {
  const me = await requireUserId(event);
  const id = routeId(event, 'You’re not in that group anymore.');
  const { askBeforeJoin } = await readInput(event, Input);
  await limit('write', me, event);
  return setAskBeforeJoin(me, id, askBeforeJoin);
});
