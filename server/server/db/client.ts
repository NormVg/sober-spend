import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';

import * as schema from './schema';

const url = process.env.DATABASE_URL;
if (!url) throw new Error('DATABASE_URL is not set. Copy .env.example to .env and fill it in.');

/**
 * One connection pool per server process. `prepare: false` because DATABASE_URL is a pooled
 * (PgBouncer, transaction mode) connection, which can't hold prepared statements.
 */
// On Vercel (Fluid compute) one instance serves many requests at once, so it keeps a small pool;
// Neon's pooler fans every instance in. Idle connections close before an instance sleeps.
export const sql = postgres(url, {
  prepare: false,
  max: process.env.VERCEL ? 5 : 10,
  idle_timeout: 20,
  connect_timeout: 10,
});
export const db = drizzle(sql, { schema, casing: 'snake_case' });
export type Db = typeof db;
