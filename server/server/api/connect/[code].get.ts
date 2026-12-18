import { getRouterParam } from 'h3';

import { apiError } from '../../lib/errors';
import { Code, previewCode } from '../../lib/connect';
import { limit } from '../../lib/rate-limit';
import { requireUserId } from '../../lib/session';

/**
 * GET /api/connect/:code — who or what a code leads to, before connecting: the person, or the
 * group's name, size and a few faces (never its id). Counts against the same limit as
 * connecting, because a code is the only key.
 */
export default defineEventHandler(async (event) => {
  const me = await requireUserId(event);
  const parsed = Code.safeParse(getRouterParam(event, 'code') ?? '');
  if (!parsed.success)
    throw apiError(
      'invalid',
      parsed.error.issues[0]?.message ?? 'That doesn’t look like a Sober Spend code.',
    );
  await limit('connect', me, event);
  return previewCode(me, parsed.data);
});
