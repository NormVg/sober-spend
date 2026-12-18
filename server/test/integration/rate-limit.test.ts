import { afterAll, describe, expect, it } from 'vitest';

import { sql } from '../../server/db/client';
import { LIMITS, limit } from '../../server/lib/rate-limit';
import { seeder } from '../seed';

const seed = seeder();

afterAll(async () => {
  await seed.cleanup();
  await sql.end();
});

describe('rate limits', () => {
  it('lets someone scan codes up to the limit in a minute, then asks them to wait', async () => {
    const asha = await seed.person('Asha Rao');
    for (let i = 0; i < LIMITS.connect; i++) await limit('connect', asha);
    await expect(limit('connect', asha)).rejects.toMatchObject({
      statusCode: 429,
      data: {
        code: 'rate_limited',
        message: 'That’s a lot in a short time. Wait a minute and try again.',
      },
    });
  });

  it('counts each person and each kind of action separately', async () => {
    const asha = await seed.person('Asha Rao');
    const bina = await seed.person('Bina Shah');
    for (let i = 0; i < LIMITS.connect; i++) await limit('connect', asha);
    await expect(limit('connect', bina)).resolves.toBeUndefined();
    await expect(limit('write', asha)).resolves.toBeUndefined();
  });
});
