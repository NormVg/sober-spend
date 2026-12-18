import { existsSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

import { defineConfig } from 'vitest/config';

const root = fileURLToPath(new URL('.', import.meta.url));
const domain = fileURLToPath(new URL('../src/domain', import.meta.url));

// The server code imports `h3` the way Nitro provides it; under pnpm it is Nuxt's dependency,
// not ours, so point at the copy Nuxt itself resolves.
const fromNuxt = createRequire(`${root}node_modules/nuxt/package.json`);
const h3 = dirname(fromNuxt.resolve('h3/package.json'));

// Integration tests need a throwaway database in `.env.test`, made with
// `npx create-db@latest -r ap-southeast-1 -t 24h -e .env.test`. Without it they're left out,
// loudly, and the unit tests still run. test/test-db.ts refuses anything but a test database.
const hasTestDb = existsSync(`${root}.env.test`);
if (!hasTestDb)
  console.warn(
    '\n[vitest] No server/.env.test: skipping the database tests (test/integration).\n' +
      '         Create one with: npx create-db@latest -r ap-southeast-1 -t 24h -e .env.test\n',
  );

export default defineConfig({
  resolve: {
    alias: { '#domain': domain, h3 },
  },
  test: {
    environment: 'node',
    include: ['test/unit/**/*.test.ts', ...(hasTestDb ? ['test/integration/**/*.test.ts'] : [])],
    globalSetup: hasTestDb ? ['test/global-setup.ts'] : [],
    setupFiles: ['test/setup.ts'],
    // Every database test file shares one small throwaway database: one file at a time keeps
    // its connection count low and its timings steady.
    fileParallelism: false,
    testTimeout: 30_000,
    hookTimeout: 60_000,
  },
});
