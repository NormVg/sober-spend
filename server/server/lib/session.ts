import type { H3Event } from 'h3';

import { auth } from './auth';
import { apiError } from './errors';

/** The signed-in user's id, or a 401 the app turns into "sign in again". */
export async function requireUserId(event: H3Event): Promise<string> {
  const session = await auth.api.getSession({ headers: event.headers });
  if (!session) throw apiError('unauthorized', 'Sign in to continue.');
  // For the request log (server/plugins/requests.ts): who a slow or failed request was for.
  event.context.userId = session.user.id;
  return session.user.id;
}
