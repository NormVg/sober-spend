import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { useSession } from '@/features/session/session';

import { api } from './client';
import type { Api } from './types';

export const ledgerKey = ['ledger'] as const;

/** All server data for the signed-in user. Screens derive what they need from it. */
export function useLedger() {
  const { session } = useSession();
  return useQuery({
    queryKey: [...ledgerKey, session?.userId],
    queryFn: () => api.getLedger(),
    enabled: !!session,
  });
}

/** Wraps an API call in a mutation that refreshes the ledger when it succeeds. */
function useLedgerMutation<K extends keyof Api>(method: K) {
  const client = useQueryClient();
  type Fn = Api[K] extends (...args: infer A) => Promise<infer R> ? { args: A; result: R } : never;
  return useMutation<Fn['result'], Error, Fn['args'][0]>({
    mutationFn: (input) => (api[method] as (i: unknown) => Promise<Fn['result']>)(input),
    onSuccess: () => client.invalidateQueries({ queryKey: ledgerKey }),
  });
}

/** What happened lately: a page of notifications with how many are unread. */
export const notificationsKey = ['notifications'] as const;
export function useNotifications() {
  const { session } = useSession();
  return useQuery({
    queryKey: [...notificationsKey, session?.userId],
    queryFn: () => api.getNotifications(),
    enabled: !!session,
  });
}

/** Opening the page is enough of a signal that they've been seen. */
export function useMarkNotificationsRead() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: () => api.markNotificationsRead(),
    onSuccess: () => client.invalidateQueries({ queryKey: notificationsKey }),
  });
}

/** Who or what a code leads to, before connecting. Never cached: it's a fresh look each time. */
export function useCodePreview(code: string | null) {
  const { session } = useSession();
  return useQuery({
    queryKey: ['connect-preview', code, session?.userId],
    queryFn: () => api.previewCode(code!),
    enabled: !!session && !!code,
    gcTime: 0,
    staleTime: Infinity,
    // Every look counts against the connect limit: don't spend tries on retries.
    retry: false,
    refetchOnWindowFocus: false,
  });
}

export const useAddExpense = () => useLedgerMutation('addExpense');
export const useEditExpense = () => useLedgerMutation('editExpense');
export const useDeleteExpense = () => useLedgerMutation('deleteExpense');
export const useSettleUp = () => useLedgerMutation('settleUp');
export const useExpenseToPayment = () => useLedgerMutation('expenseToPayment');
export const useAddSubscription = () => useLedgerMutation('addSubscription');
export const useEditSubscription = () => useLedgerMutation('editSubscription');
export const useDeleteSubscription = () => useLedgerMutation('deleteSubscription');
export const useRecordSubscription = () => useLedgerMutation('recordSubscription');
export const useSkipSubscription = () => useLedgerMutation('skipSubscription');
export const useCreateGroup = () => useLedgerMutation('createGroup');
export const useAddGroupMembers = () => useLedgerMutation('addGroupMembers');
export const useConnect = () => useLedgerMutation('connect');
export const useUpdateProfile = () => useLedgerMutation('updateProfile');
export const useRemoveFriend = () => useLedgerMutation('removeFriend');
export const useLeaveGroup = () => useLedgerMutation('leaveGroup');
export const useSetAskBeforeJoin = () => useLedgerMutation('setAskBeforeJoin');
export const useAcceptJoinRequest = () => useLedgerMutation('acceptJoinRequest');
export const useDeclineJoinRequest = () => useLedgerMutation('declineJoinRequest');

/** My wishlist: private, so it has its own key and never rides along with the ledger. */
export const wishlistKey = ['wishlist'] as const;
export function useWishlist() {
  const { session } = useSession();
  return useQuery({
    queryKey: [...wishlistKey, session?.userId],
    queryFn: () => api.getWishlist(),
    enabled: !!session,
  });
}

/** Wraps a wishlist call in a mutation that refreshes the wishlist when it succeeds. */
function useWishlistMutation<K extends 'addWish' | 'editWish' | 'removeWish'>(method: K) {
  const client = useQueryClient();
  type Fn = Api[K] extends (...args: infer A) => Promise<infer R> ? { args: A; result: R } : never;
  return useMutation<Fn['result'], Error, Fn['args'][0]>({
    mutationFn: (input) => (api[method] as (i: unknown) => Promise<Fn['result']>)(input),
    onSuccess: () => client.invalidateQueries({ queryKey: wishlistKey }),
  });
}

export const useAddWish = () => useWishlistMutation('addWish');
export const useEditWish = () => useWishlistMutation('editWish');
export const useRemoveWish = () => useWishlistMutation('removeWish');
