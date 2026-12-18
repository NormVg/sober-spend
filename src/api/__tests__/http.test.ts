import { httpApi } from '../http';
import { ApiError } from '../types';

const mockGetSession = jest.fn();
jest.mock('@/lib/auth-client', () => ({
  authClient: {
    getCookie: async () => 'better-auth.session_token=abc',
    getSession: () => mockGetSession(),
  },
}));
jest.mock('@/lib/config', () => ({ API_URL: 'https://api.test' }));

const fetchMock = jest.fn<Promise<Response>, [string, RequestInit]>();

beforeEach(() => {
  fetchMock.mockReset();
  mockGetSession.mockReset();
  globalThis.fetch = fetchMock as unknown as typeof fetch;
});

function reply(status: number, body?: unknown) {
  fetchMock.mockResolvedValueOnce(
    new Response(body === undefined ? null : JSON.stringify(body), {
      status,
      headers: { 'Content-Type': 'application/json' },
    }),
  );
}

async function failure(promise: Promise<unknown>): Promise<ApiError> {
  try {
    await promise;
  } catch (error) {
    if (error instanceof ApiError) return error;
    throw error;
  }
  throw new Error('expected the request to fail');
}

describe('talking to the server', () => {
  it('sends the session cookie and a JSON body', async () => {
    reply(200, { id: 'stl_1' });
    await httpApi.settleUp({ withUserId: 'u_bina', amountMinor: 500, direction: 'i_paid' });
    const [url, init] = fetchMock.mock.calls[0]!;
    expect(url).toBe('https://api.test/api/settlements');
    expect(init.method).toBe('POST');
    expect(init.headers).toMatchObject({
      Cookie: 'better-auth.session_token=abc',
      'Content-Type': 'application/json',
    });
    expect(JSON.parse(init.body as string)).toEqual({
      withUserId: 'u_bina',
      amountMinor: 500,
      direction: 'i_paid',
    });
  });

  it('escapes ids placed in the path', async () => {
    reply(204);
    await httpApi.deleteExpense('exp/../1');
    expect(fetchMock.mock.calls[0]![0]).toBe('https://api.test/api/expenses/exp%2F..%2F1');
  });

  it('looks at a code with a GET, and asks to join with `request`', async () => {
    reply(200, { kind: 'friend', user: { id: 'u_1' }, already: false });
    await httpApi.previewCode('G-GOA222');
    expect(fetchMock.mock.calls[0]![0]).toBe('https://api.test/api/connect/G-GOA222');
    expect(fetchMock.mock.calls[0]![1].method).toBe('GET');
    reply(200, { kind: 'request', group: { name: 'Goa trip' } });
    await httpApi.connect({ code: 'G-GOA222', request: true });
    expect(JSON.parse(fetchMock.mock.calls[1]![1].body as string)).toEqual({
      code: 'G-GOA222',
      request: true,
    });
  });

  it('asks for every kind of notification', async () => {
    reply(200, { notifications: [], unread: 0 });
    await httpApi.getNotifications();
    expect(fetchMock.mock.calls[0]![0]).toBe('https://api.test/api/notifications?kinds=all');
  });

  it('treats an empty 204 reply as success', async () => {
    reply(204);
    await expect(httpApi.deleteExpense('exp_1')).resolves.toBeUndefined();
  });
});

describe('server errors reach the person unchanged', () => {
  it('shows the server’s own message and code, word for word', async () => {
    const message = 'Settle up with Bina Shah before you leave Goa trip.';
    reply(409, { statusCode: 409, message, data: { code: 'conflict', message } });
    const error = await failure(httpApi.leaveGroup('grp_1'));
    expect(error.message).toBe(message);
    expect(error.code).toBe('conflict');
  });

  it('keeps the server’s message for refused input', async () => {
    reply(400, { data: { code: 'invalid', message: 'You can only split with your friends.' } });
    const error = await failure(
      httpApi.addExpense({
        description: '',
        amountMinor: 100,
        category: 'food',
        paidBy: 'u_me',
        participantIds: ['u_me', 'u_dev'],
        groupId: null,
      }),
    );
    expect(error).toMatchObject({
      code: 'invalid',
      message: 'You can only split with your friends.',
    });
  });

  it('falls back to a code from the HTTP status when the body has none', async () => {
    reply(404, { message: 'Page not found' });
    const error = await failure(httpApi.getLedger());
    expect(error).toMatchObject({ code: 'not_found', message: 'Page not found' });
  });

  it('knows a rate limit by its status when the body says nothing', async () => {
    reply(429, { message: 'Too many requests' });
    const error = await failure(httpApi.connect({ code: 'U-ABCD22' }));
    expect(error.code).toBe('rate_limited');
  });

  it('hides a server crash behind a calm message', async () => {
    reply(500, { message: 'TypeError: cannot read properties of undefined' });
    const error = await failure(httpApi.getLedger());
    expect(error).toMatchObject({
      code: 'server',
      message: 'Something went wrong on our side. Try again.',
    });
  });

  it('copes with an error reply that is not JSON', async () => {
    fetchMock.mockResolvedValueOnce(new Response('<html>Bad gateway</html>', { status: 502 }));
    const error = await failure(httpApi.getLedger());
    expect(error).toMatchObject({
      code: 'server',
      message: 'Something went wrong on our side. Try again.',
    });
  });

  it('says to check the connection when the server cannot be reached', async () => {
    fetchMock.mockRejectedValueOnce(new TypeError('Network request failed'));
    const error = await failure(httpApi.getLedger());
    expect(error).toMatchObject({
      code: 'network',
      message: 'Can’t reach Sober Spend. Check your connection and try again.',
    });
  });

  it('refreshes the session, signing out, when the server no longer knows it', async () => {
    reply(401, { data: { code: 'unauthorized', message: 'Sign in to continue.' } });
    const error = await failure(httpApi.getLedger());
    expect(error).toMatchObject({ code: 'unauthorized', message: 'Sign in to continue.' });
    expect(mockGetSession).toHaveBeenCalledTimes(1);
  });

  it('does not touch the session for other errors', async () => {
    reply(403, {
      data: { code: 'forbidden', message: 'Only the person who added it can delete it.' },
    });
    await failure(httpApi.deleteExpense('exp_1'));
    expect(mockGetSession).not.toHaveBeenCalled();
  });
});
