import { readFileSync } from 'node:fs';
import { parseEnv } from 'node:util';

/**
 * The database the integration tests may use, and nothing else. It is read only from
 * `server/.env.test` (a throwaway Prisma Postgres from create-db); `.env` and
 * `.env.production.local` are never opened. Anything that looks like production is refused.
 */
export function testDatabaseUrl(): string {
  const file = new URL('../.env.test', import.meta.url);
  const url = parseEnv(readFileSync(file, 'utf8')).DATABASE_URL;
  if (!url) throw new Error('server/.env.test has no DATABASE_URL.');
  assertSafeTestDatabase(url);
  return url;
}

/** Throws unless `url` is safe to fill with test rows and wipe. */
export function assertSafeTestDatabase(url: string): void {
  let host: string;
  try {
    host = new URL(url).hostname.toLowerCase();
  } catch {
    throw new Error('DATABASE_URL in server/.env.test is not a valid URL.');
  }
  if (host.includes('neon.tech'))
    throw new Error(
      'Refusing to run tests against a Neon database: production lives on Neon. ' +
        'Use a throwaway database in server/.env.test.',
    );
  if (process.env.VERCEL || process.env.NODE_ENV === 'production')
    throw new Error('Refusing to run database tests in a production environment.');
  // Something already exported a different DATABASE_URL into this shell (say, from
  // .env.production.local): stop rather than risk server code picking it up.
  const ambient = process.env.DATABASE_URL;
  if (ambient && ambient !== url)
    throw new Error(
      'DATABASE_URL is set in the environment and differs from server/.env.test. ' +
        'Unset it before running the tests.',
    );
}
