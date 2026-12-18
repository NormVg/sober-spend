import { createError } from 'h3';

export type ErrorCode =
  'not_found' | 'invalid' | 'unauthorized' | 'forbidden' | 'conflict' | 'rate_limited';

const STATUS: Record<ErrorCode, number> = {
  invalid: 400,
  unauthorized: 401,
  forbidden: 403,
  not_found: 404,
  conflict: 409,
  rate_limited: 429,
};

/** An error the app shows as-is: `message` is written for the person using the app. */
export function apiError(code: ErrorCode, message: string) {
  return createError({
    statusCode: STATUS[code],
    statusMessage: code,
    message,
    data: { code, message },
  });
}

/** The single row an insert/update returned; anything else is a server bug, not user error. */
export function one<T>(rows: T[]): T {
  const row = rows[0];
  if (row === undefined)
    throw createError({ statusCode: 500, message: 'Something went wrong. Try again.' });
  return row;
}
