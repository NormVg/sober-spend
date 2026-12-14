import { markAllRead } from '../../lib/notifications';
import { requireUserId } from '../../lib/session';

/** POST /api/notifications/read — the page was open, so everything of mine is seen. */
export default defineEventHandler(async (event) => {
  const me = await requireUserId(event);
  await markAllRead(me);
  return { unread: 0 };
});
