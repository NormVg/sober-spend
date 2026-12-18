/**
 * The Sober Spend server (server/, Nuxt). Every request carries the Better Auth session cookie;
 * the server decides what this person may see and do, and its error messages are shown as-is.
 */
import { Platform } from 'react-native';

import { dayOf } from '@/domain/subscriptions';
import { authClient } from '@/lib/auth-client';
import { API_URL } from '@/lib/config';

import { ApiError, type Api, type ApiErrorCode } from './types';

const CODES: Record<number, ApiErrorCode> = {
  400: 'invalid',
  401: 'unauthorized',
  403: 'forbidden',
  404: 'not_found',
  409: 'conflict',
  429: 'rate_limited',
};

async function request<T>(
  method: 'GET' | 'POST' | 'PATCH' | 'DELETE',
  path: string,
  body?: unknown,
) {
  // Phone: send the session cookie kept in SecureStore by hand. Web: the browser sends the
  // first-party cookie itself.
  const cookie = Platform.OS === 'web' ? null : await authClient.getCookie();
  let res: Response;
  try {
    res = await fetch(`${API_URL}${path}`, {
      method,
      headers: {
        Accept: 'application/json',
        ...(body !== undefined && { 'Content-Type': 'application/json' }),
        ...(cookie && { Cookie: cookie }),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
      credentials: Platform.OS === 'web' ? 'include' : 'omit',
    });
  } catch {
    throw new ApiError('Can’t reach Sober Spend. Check your connection and try again.', 'network');
  }

  if (res.status === 204) return undefined as T;
  const data: unknown = await res.json().catch(() => null);
  if (res.ok) return data as T;

  const payload = (data ?? {}) as {
    message?: string;
    data?: { code?: ApiErrorCode; message?: string };
  };
  const code = payload.data?.code ?? CODES[res.status] ?? 'server';
  // The server no longer recognises this session (expired, revoked): refresh it, which signs
  // the app out and returns to the sign-in screen.
  if (code === 'unauthorized') void authClient.getSession();
  throw new ApiError(
    payload.data?.message ??
      (res.status >= 500 ? 'Something went wrong on our side. Try again.' : payload.message) ??
      'Something went wrong. Try again.',
    code,
  );
}

export const httpApi: Api = {
  // My local date, so renewals are caught up on my calendar, not the server's.
  getLedger: () => request('GET', `/api/ledger?today=${dayOf(new Date())}`),
  updateProfile: (input) => request('PATCH', '/api/me', input),
  deleteAccount: () => request('DELETE', '/api/me'),
  previewCode: (code) => request('GET', `/api/connect/${encodeURIComponent(code)}`),
  connect: (input) => request('POST', '/api/connect', input),
  createGroup: (input) => request('POST', '/api/groups', input),
  addGroupMembers: ({ groupId, userIds }) =>
    request('POST', `/api/groups/${encodeURIComponent(groupId)}/members`, { userIds }),
  addExpense: (input) => request('POST', '/api/expenses', input),
  editExpense: (input) => request('PATCH', `/api/expenses/${encodeURIComponent(input.id)}`, input),
  deleteExpense: (id) => request('DELETE', `/api/expenses/${encodeURIComponent(id)}`),
  settleUp: (input) => request('POST', '/api/settlements', input),
  expenseToPayment: (id) => request('POST', `/api/expenses/${encodeURIComponent(id)}/to-payment`),
  addSubscription: (input) => request('POST', '/api/subscriptions', input),
  editSubscription: ({ id, ...input }) =>
    request('PATCH', `/api/subscriptions/${encodeURIComponent(id)}`, input),
  deleteSubscription: (id) => request('DELETE', `/api/subscriptions/${encodeURIComponent(id)}`),
  recordSubscription: (id) =>
    request(
      'POST',
      `/api/subscriptions/${encodeURIComponent(id)}/record?today=${dayOf(new Date())}`,
    ),
  skipSubscription: (id) => request('POST', `/api/subscriptions/${encodeURIComponent(id)}/skip`),
  removeFriend: (id) => request('DELETE', `/api/friends/${encodeURIComponent(id)}`),
  setAskBeforeJoin: ({ groupId, askBeforeJoin }) =>
    request('PATCH', `/api/groups/${encodeURIComponent(groupId)}`, { askBeforeJoin }),
  acceptJoinRequest: ({ groupId, userId }) =>
    request(
      'POST',
      `/api/groups/${encodeURIComponent(groupId)}/requests/${encodeURIComponent(userId)}`,
    ),
  declineJoinRequest: ({ groupId, userId }) =>
    request(
      'DELETE',
      `/api/groups/${encodeURIComponent(groupId)}/requests/${encodeURIComponent(userId)}`,
    ),
  leaveGroup: (id) => request('POST', `/api/groups/${encodeURIComponent(id)}/leave`),
  // Every kind: this app knows how to show join requests.
  getNotifications: () => request('GET', '/api/notifications?kinds=all'),
  markNotificationsRead: () => request('POST', '/api/notifications/read'),
  getWishlist: () => request('GET', '/api/wishlist'),
  addWish: (input) => request('POST', '/api/wishlist', input),
  editWish: ({ id, ...changes }) =>
    request('PATCH', `/api/wishlist/${encodeURIComponent(id)}`, changes),
  removeWish: (id) => request('DELETE', `/api/wishlist/${encodeURIComponent(id)}`),
};
