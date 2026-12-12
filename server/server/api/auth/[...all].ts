import { auth } from '../../lib/auth';

/** Better Auth: sign-in with Google, sessions, sign-out. https://better-auth.com/docs */
export default defineEventHandler((event) => auth.handler(toWebRequest(event)));
