import { drizzle } from 'drizzle-orm/postgres-js';
import { migrate } from 'drizzle-orm/postgres-js/migrator';
import postgres from 'postgres';
import type { TestProject } from 'vitest/node';

import { testDatabaseUrl } from './test-db';

declare module 'vitest' {
  export interface ProvidedContext {
    databaseUrl: string;
  }
}

/** Brings the throwaway database up to the current schema, then hands its URL to the tests. */
export default async function setup(project: TestProject) {
  const url = testDatabaseUrl();
  const client = postgres(url, { max: 1, onnotice: () => {} });
  try {
    await migrate(drizzle(client), {
      migrationsFolder: new URL('../server/db/migrations', import.meta.url).pathname,
    });
  } finally {
    await client.end();
  }
  project.provide('databaseUrl', url);
}
