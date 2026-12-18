/**
 * The server's configuration, read once. See .env.example for what each one is.
 */

/** Where this server is reachable, without a trailing slash (Google and AI apps call back here). */
export const APP_URL = (process.env.BETTER_AUTH_URL ?? 'http://localhost:3100').replace(/\/$/, '');

/**
 * What a working deployment needs. Missing any of these, the server still starts (the landing
 * page and legal pages don't need them), but sign-in or the connector won't work.
 */
const REQUIRED = [
  ['DATABASE_URL', 'the ledger has nowhere to live'],
  ['BETTER_AUTH_URL', 'sign-in callbacks and the AI connector point at localhost'],
  ['GOOGLE_CLIENT_ID', 'Google sign-in is off'],
  ['GOOGLE_CLIENT_SECRET', 'Google sign-in is off'],
] as const;

/** Each missing setting with what breaks without it. Values are never read out, only presence. */
export function missingEnv(): string[] {
  const missing: string[] = REQUIRED.filter(([name]) => !process.env[name]).map(
    ([name, why]) => `${name} (${why})`,
  );
  if (!process.env.BETTER_AUTH_SECRET && !process.env.BETTER_AUTH_SECRETS)
    missing.push('BETTER_AUTH_SECRET or BETTER_AUTH_SECRETS (sessions can’t be signed)');
  return missing;
}

/** The deployed commit, for /api/health and logs. Vercel sets it; elsewhere it's "dev". */
export const VERSION = process.env.VERCEL_GIT_COMMIT_SHA?.slice(0, 7) ?? 'dev';
