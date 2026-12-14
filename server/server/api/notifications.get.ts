import { notificationsFor } from '../lib/notifications';
import { requireUserId } from '../lib/session';

/** GET /api/notifications — what happened lately, newest first, with how many are unread. */
export default defineEventHandler(async (event) => notificationsFor(await requireUserId(event)));
