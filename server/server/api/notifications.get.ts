import { getQuery } from 'h3';

import { notificationsFor } from '../lib/notifications';
import { requireUserId } from '../lib/session';

/**
 * GET /api/notifications — what happened lately, newest first, with how many are unread.
 * `?kinds=all` includes the kinds older apps can't show (join requests); without it they're
 * left out.
 */
export default defineEventHandler(async (event) =>
  notificationsFor(await requireUserId(event), { allKinds: getQuery(event).kinds === 'all' }),
);
