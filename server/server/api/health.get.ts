import { sql } from '../db/client';
import { googleEnabled } from '../lib/auth';

/** GET /api/health — is the server up, can it reach the database, is Google sign-in configured. */
export default defineEventHandler(async (event) => {
  const started = Date.now();
  try {
    await sql`select 1`;
    return {
      ok: true,
      database: { ok: true, latencyMs: Date.now() - started },
      googleSignIn: googleEnabled,
    };
  } catch {
    setResponseStatus(event, 503);
    return { ok: false, database: { ok: false }, googleSignIn: googleEnabled };
  }
});
