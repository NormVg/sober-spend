import { sql } from '../db/client';
import { googleEnabled } from '../lib/auth';
import { VERSION } from '../lib/env';

/**
 * GET /api/health — is the server up, can it reach the database, is Google sign-in configured,
 * and which build is answering. Never cached: a monitor wants this instant's answer.
 */
export default defineEventHandler(async (event) => {
  setResponseHeader(event, 'cache-control', 'no-store');
  const started = Date.now();
  const about = { version: VERSION, region: process.env.VERCEL_REGION ?? null };
  try {
    await sql`select 1`;
    return {
      ok: true,
      database: { ok: true, latencyMs: Date.now() - started },
      googleSignIn: googleEnabled,
      ...about,
    };
  } catch (error) {
    console.error('[health] database unreachable', error);
    setResponseStatus(event, 503);
    return { ok: false, database: { ok: false }, googleSignIn: googleEnabled, ...about };
  }
});
