import { z } from 'zod';

import { readInput } from '../lib/body';
import { Code, connectCode } from '../lib/connect';
import { limit } from '../lib/rate-limit';
import { requireUserId } from '../lib/session';

const Input = z.object({
  code: Code,
  /** Sent by apps that know groups can ask first: a request instead of a refusal. */
  request: z.boolean().optional(),
});

/**
 * POST /api/connect — a scanned or typed code: add a friend (U-…) or join a group (G-…).
 * A group that asks before people join gets a request (`{ kind: 'request' }`) when the app
 * sends `request: true`; apps from before then get a message saying to update.
 */
export default defineEventHandler(async (event) => {
  const me = await requireUserId(event);
  const { code, request } = await readInput(event, Input);
  // Every lookup counts, found or not: a code is the only key to a friendship or a group.
  await limit('connect', me, event);
  return connectCode(me, code, { request });
});
