import type { H3Event } from 'h3';
import { getRouterParam, readBody } from 'h3';
import { z } from 'zod';

import { apiError } from './errors';

/** Reads and validates a JSON body; the first problem becomes the message the app shows. */
export async function readInput<S extends z.ZodType>(
  event: H3Event,
  schema: S,
): Promise<z.infer<S>> {
  const result = schema.safeParse(await readBody(event).catch(() => undefined));
  if (!result.success)
    throw apiError(
      'invalid',
      result.error.issues[0]?.message ?? 'Check the details and try again.',
    );
  return result.data;
}

/** Ids are ours (`exp_…`, `grp_…`) or Better Auth's: short, no spaces. */
const Id = z.string().min(1).max(100).regex(/^\S+$/);

/**
 * An id in the path (`:id`, or another `param`). One that can't be an id can't name anything
 * you have, so it's the same 404 the route gives for an id that's gone.
 */
export function routeId(event: H3Event, notFound: string, param = 'id'): string {
  const result = Id.safeParse(getRouterParam(event, param));
  if (!result.success) throw apiError('not_found', notFound);
  return result.data;
}
