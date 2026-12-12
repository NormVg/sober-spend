import { neon } from '@neondatabase/serverless';

let client: ReturnType<typeof neon> | undefined;

/** Postgres (Neon) over HTTP. Reads DATABASE_URL from the environment (server/.env in dev). */
export function useDb() {
  if (!client) {
    const url = process.env.DATABASE_URL;
    if (!url) throw new Error('DATABASE_URL is not set. Copy .env.example to .env and fill it in.');
    client = neon(url);
  }
  return client;
}
