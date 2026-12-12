import type { H3Event } from 'h3';
import { readBody } from 'h3';
import type { z } from 'zod';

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
