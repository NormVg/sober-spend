import { sql } from 'drizzle-orm';
import { setResponseHeader, type H3Event } from 'h3';

import { db } from '../db/client';
import { rateLimit } from '../db/schema';
import { apiError } from './errors';

/**
 * How often one person may do something, counted in Postgres so every function instance shares
 * the count. It borrows Better Auth's `rate_limit` table under keys of its own (`app:…`).
 *
 * Windows are one minute at most: Better Auth prunes any row of that table whose `last_request`
 * is older than its longest window (60s, `rateLimit.window` in auth.ts), so a longer window here
 * would be cut short without warning. A longer window needs a table of its own (a migration).
 */
const WINDOW_MS = 60_000;

/** Requests per minute, per person. Generous for a person, tight for a script. */
export const LIMITS = {
  /** Scanning or typing a code. Low, because a code is all that stands between a stranger and
   * a friendship or a group's history: this keeps guessing slow. */
  connect: 10,
  /** Adding, changing or deleting an expense, settling up, making or filling a group. */
  write: 60,
  /** One AI connector tool call. */
  mcp: 60,
} as const;

/**
 * Counts one more `action` for `userId`; past the limit, a 429 the app shows as-is. `event`,
 * when there is one, gets a Retry-After header.
 */
export async function limit(
  action: keyof typeof LIMITS,
  userId: string,
  event?: H3Event,
): Promise<void> {
  const key = `app:${action}:${userId}`;
  const now = Date.now();
  // One statement: start a window, or count into the current one (`last_request` is when the
  // window started).
  const expired = sql`${rateLimit.lastRequest} <= ${now - WINDOW_MS}`;
  const [row] = await db
    .insert(rateLimit)
    .values({ id: key, key, count: 1, lastRequest: now })
    .onConflictDoUpdate({
      target: rateLimit.key,
      set: {
        count: sql`case when ${expired} then 1 else ${rateLimit.count} + 1 end`,
        lastRequest: sql`case when ${expired} then ${now} else ${rateLimit.lastRequest} end`,
      },
    })
    .returning({ count: rateLimit.count, startedAt: rateLimit.lastRequest });
  if (!row || row.count <= LIMITS[action]) return;

  const retryAfter = Math.max(1, Math.ceil((row.startedAt + WINDOW_MS - now) / 1000));
  if (event) setResponseHeader(event, 'retry-after', retryAfter);
  throw apiError('rate_limited', 'That’s a lot in a short time. Wait a minute and try again.');
}
