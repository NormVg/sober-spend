import { inject } from 'vitest';

import { assertSafeTestDatabase } from './test-db';

// Runs in each test worker before its file loads. The server's db client reads DATABASE_URL
// when it is first imported, so the test database must be in place before then. Unit tests
// get no URL at all: anything that reaches for the database without mocking it fails loudly.
const url = inject('databaseUrl');
if (url) {
  assertSafeTestDatabase(url);
  process.env.DATABASE_URL = url;
} else {
  delete process.env.DATABASE_URL;
}
