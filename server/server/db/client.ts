import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';

import * as schema from './schema';

const url = process.env.DATABASE_URL;
if (!url) throw new Error('DATABASE_URL is not set. Copy .env.example to .env and fill it in.');

/**
 * One connection pool per server process. `prepare: false` because DATABASE_URL is a pooled
 * (PgBouncer, transaction mode) connection, which can't hold prepared statements.
 */
// On Vercel each function instance serves one request at a time, so one connection each;
// Neon's pooler fans them in. A long-running Node server keeps a small pool.
export const sql = postgres(url, { prepare: false, max: process.env.VERCEL ? 1 : 10 });
export const db = drizzle(sql, { schema, casing: 'snake_case' });
export type Db = typeof db;
