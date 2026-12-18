import { describe, expect, it, vi } from 'vitest';
import { z } from 'zod';

import { readInput } from '../../server/lib/body';
import { apiError, one, type ErrorCode } from '../../server/lib/errors';

// readInput reads the request body through h3; here the "event" carries the body directly.
vi.mock('h3', async (original) => ({
  ...(await original<typeof import('h3')>()),
  readBody: vi.fn(async (event: { body?: unknown; broken?: boolean }) => {
    if (event.broken) throw new Error('Invalid JSON');
    return event.body;
  }),
}));

type Event = Parameters<typeof readInput>[0];
const event = (body: unknown, broken = false) => ({ body, broken }) as unknown as Event;

describe('errors the app shows', () => {
  it.each<[ErrorCode, number]>([
    ['invalid', 400],
    ['unauthorized', 401],
    ['forbidden', 403],
    ['not_found', 404],
    ['conflict', 409],
    ['rate_limited', 429],
  ])('sends a %s error as HTTP %i with { data: { code, message } }', (code, status) => {
    const error = apiError(code, 'Settle up with Bina first.');
    expect(error.statusCode).toBe(status);
    expect(error.data).toEqual({ code, message: 'Settle up with Bina first.' });
    expect(error.message).toBe('Settle up with Bina first.');
  });

  it('keeps the message word for word, curly apostrophes included', () => {
    const message = 'You can only add people you’re connected to.';
    expect(apiError('forbidden', message).data).toEqual({ code: 'forbidden', message });
  });

  it('returns the single row a write gave back', () => {
    expect(one([{ id: 'exp_1' }])).toEqual({ id: 'exp_1' });
  });

  it('turns a write that returned nothing into a plain 500, not a user error', () => {
    expect(() => one([])).toThrow(
      expect.objectContaining({ statusCode: 500, message: 'Something went wrong. Try again.' }),
    );
  });
});

describe('reading a request body', () => {
  const Schema = z.object({ name: z.string().trim().min(1, 'Enter your name.') });

  it('returns the parsed, cleaned-up input', async () => {
    await expect(readInput(event({ name: '  Asha  ' }), Schema)).resolves.toEqual({
      name: 'Asha',
    });
  });

  it('refuses invalid input with the schema’s own message as a 400', async () => {
    await expect(readInput(event({ name: '   ' }), Schema)).rejects.toMatchObject({
      statusCode: 400,
      data: { code: 'invalid', message: 'Enter your name.' },
    });
  });

  it('refuses a body that is not JSON as invalid rather than crashing', async () => {
    await expect(readInput(event(undefined, true), Schema)).rejects.toMatchObject({
      statusCode: 400,
      data: { code: 'invalid' },
    });
  });
});
