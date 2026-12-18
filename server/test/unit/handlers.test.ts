import type { EventHandler } from 'h3';
import { beforeEach, describe, expect, it, vi } from 'vitest';

/**
 * PATCH /api/me and POST /api/connect run here as written, with the signed-in user and the
 * database replaced: the body goes through the real validation, and the stub database records
 * what the handler asked it to write.
 */
const state = vi.hoisted(() => {
  // Nitro auto-imports this in the real server.
  Object.assign(globalThis, { defineEventHandler: (handler: unknown) => handler });
  return {
    written: undefined as Record<string, unknown> | undefined,
    found: [] as { id: string; name: string; code: string }[],
  };
});

vi.mock('h3', async (original) => ({
  ...(await original<typeof import('h3')>()),
  readBody: vi.fn(async (event: { body?: unknown }) => event.body),
}));

vi.mock('../../server/lib/session', () => ({ requireUserId: async () => 'u_me' }));
// Rate limits are counted in Postgres; test/integration/rate-limit.test.ts covers them.
vi.mock('../../server/lib/rate-limit', () => ({ limit: async () => undefined }));

vi.mock('../../server/db/client', () => {
  const chain = (rows: () => unknown[]) => ({
    where: () => ({ returning: async () => rows() }),
  });
  return {
    sql: {},
    db: {
      update: () => ({
        set: (values: Record<string, unknown>) => {
          state.written = values;
          return chain(() => [
            { id: 'u_me', name: 'Asha', code: 'U-ASHA22', image: null, upiId: null, ...values },
          ]);
        },
      }),
      select: () => ({ from: () => ({ where: async () => state.found }) }),
      insert: () => ({ values: () => ({ onConflictDoNothing: async () => undefined }) }),
    },
  };
});

const { default: updateMe } = (await import('../../server/api/me.patch')) as {
  default: EventHandler;
};
const { default: connect } = (await import('../../server/api/connect.post')) as {
  default: EventHandler;
};

const call = (handler: EventHandler, body: unknown) =>
  handler({ body } as unknown as Parameters<EventHandler>[0]);

beforeEach(() => {
  state.written = undefined;
  state.found = [];
});

describe('PATCH /api/me', () => {
  it('changes only the name when only the name is sent, as older apps do', async () => {
    const me = await call(updateMe, { name: '  Asha Rao ' });
    expect(state.written).toEqual({ name: 'Asha Rao' });
    expect(me).toMatchObject({ id: 'u_me', name: 'Asha Rao' });
  });

  it('saves a UPI ID tidied to lower case', async () => {
    await call(updateMe, { upiId: '  Asha.Rao@OkICICI ' });
    expect(state.written).toEqual({ upiId: 'asha.rao@okicici' });
  });

  it.each([[''], ['   '], [null]])('removes the UPI ID when it is sent as %j', async (upiId) => {
    await call(updateMe, { upiId });
    expect(state.written).toEqual({ upiId: null });
  });

  it('refuses something that is not a UPI ID, saying what one looks like', async () => {
    await expect(call(updateMe, { upiId: 'asha' })).rejects.toMatchObject({
      statusCode: 400,
      data: {
        code: 'invalid',
        message: 'Enter a UPI ID like name@bank — it’s in your UPI app’s profile.',
      },
    });
    expect(state.written).toBeUndefined();
  });

  it('refuses an empty name', async () => {
    await expect(call(updateMe, { name: '   ' })).rejects.toMatchObject({
      data: { code: 'invalid', message: 'Enter your name.' },
    });
    expect(state.written).toBeUndefined();
  });

  it('saves a monthly budget, and removes it when sent as null', async () => {
    await call(updateMe, { monthlyBudgetMinor: 2500000 });
    expect(state.written).toEqual({ monthlyBudgetMinor: 2500000 });
    await call(updateMe, { monthlyBudgetMinor: null });
    expect(state.written).toEqual({ monthlyBudgetMinor: null });
  });

  it.each([[0], [99], [100.5], [1_000_000_001], ['5000']])(
    'refuses a monthly budget of %j with the allowed range',
    async (monthlyBudgetMinor) => {
      await expect(call(updateMe, { monthlyBudgetMinor })).rejects.toMatchObject({
        data: { code: 'invalid', message: 'Enter a monthly budget between 1 and 1,00,00,000.' },
      });
      expect(state.written).toBeUndefined();
    },
  );

  it('refuses a request that changes nothing', async () => {
    await expect(call(updateMe, {})).rejects.toMatchObject({
      data: { code: 'invalid', message: 'No changes to save.' },
    });
  });
});

describe('POST /api/connect', () => {
  it('reads a typed code in any case, with spaces around it', async () => {
    await expect(call(connect, { code: ' u-abcd22 ' })).rejects.toMatchObject({
      data: { code: 'not_found', message: 'No one has the code U-ABCD22. Check it and try again.' },
    });
  });

  it('refuses something that is not a Sober Spend code', async () => {
    await expect(call(connect, { code: 'hello' })).rejects.toMatchObject({
      data: { code: 'invalid', message: 'That doesn’t look like a Sober Spend code.' },
    });
  });

  it('refuses your own code', async () => {
    state.found = [{ id: 'u_me', name: 'Asha', code: 'U-ASHA22' }];
    await expect(call(connect, { code: 'U-ASHA22' })).rejects.toMatchObject({
      data: { code: 'invalid', message: 'That’s your own code.' },
    });
  });

  it('adds a friend from their code', async () => {
    state.found = [{ id: 'u_bina', name: 'Bina', code: 'U-BINA22' }];
    await expect(call(connect, { code: 'U-BINA22' })).resolves.toMatchObject({
      kind: 'friend',
      user: { id: 'u_bina', name: 'Bina', code: 'U-BINA22' },
    });
  });
});
