import type { H3Event } from 'h3';

import { auth } from './auth';
import { apiError } from './errors';

/** The signed-in user's id, or a 401 the app turns into "sign in again". */
export async function requireUserId(event: H3Event): Promise<string> {
  const session = await auth.api.getSession({ headers: event.headers });
  if (!session) throw apiError('unauthorized', 'Sign in to continue.');
  return session.user.id;
}
