import type {
  ConnectPreview,
  Expense,
  Group,
  Ledger,
  Settlement,
  User,
  UserId,
} from '#domain/types';

/** An error from the server, with its message written for the person reading it. */
export class ApiError extends Error {
  constructor(
    message: string,
    readonly code: string,
  ) {
    super(message);
  }
}

export async function call<T>(
  method: 'GET' | 'POST' | 'PATCH' | 'DELETE',
  path: string,
  body?: unknown,
) {
  try {
    return await $fetch<T>(path, { method, body: body as Record<string, unknown> | undefined });
  } catch (e) {
    const err = e as { statusCode?: number; data?: { data?: { code?: string; message?: string } } };
    if (err.statusCode === undefined)
      throw new ApiError(
        'Can’t reach Sober Spend. Check your connection and try again.',
        'network',
      );
    if (err.statusCode === 401) {
      // The session ended (signed out elsewhere, expired): back to sign-in.
      void navigateTo('/app/sign-in');
    }
    throw new ApiError(
      err.data?.data?.message ??
        (err.statusCode >= 500
          ? 'Something went wrong on our side. Try again.'
          : 'Something went wrong. Try again.'),
      err.data?.data?.code ?? 'server',
    );
  }
}

/** The server's API (server/api/*): the same contract the phone app uses (src/api/types.ts). */
export const api = {
  ledger: () => call<Ledger>('GET', '/api/ledger'),
  previewCode: (code: string) =>
    call<ConnectPreview>('GET', `/api/connect/${encodeURIComponent(code)}`),
  connect: (input: { code: string; request?: boolean }) =>
    call<
      | { kind: 'friend'; user: User }
      | { kind: 'group'; group: Group }
      | { kind: 'request'; group: { name: string } }
    >('POST', '/api/connect', input),
  setAskBeforeJoin: (input: { groupId: string; askBeforeJoin: boolean }) =>
    call<Group>('PATCH', `/api/groups/${encodeURIComponent(input.groupId)}`, {
      askBeforeJoin: input.askBeforeJoin,
    }),
  acceptJoinRequest: (input: { groupId: string; userId: UserId }) =>
    call<Group>(
      'POST',
      `/api/groups/${encodeURIComponent(input.groupId)}/requests/${encodeURIComponent(input.userId)}`,
    ),
  declineJoinRequest: (input: { groupId: string; userId: UserId }) =>
    call<void>(
      'DELETE',
      `/api/groups/${encodeURIComponent(input.groupId)}/requests/${encodeURIComponent(input.userId)}`,
    ),
  createGroup: (input: { name: string; memberIds: UserId[] }) =>
    call<Group>('POST', '/api/groups', input),
  addGroupMembers: (input: { groupId: string; userIds: UserId[] }) =>
    call<Group>('POST', `/api/groups/${encodeURIComponent(input.groupId)}/members`, {
      userIds: input.userIds,
    }),
  addExpense: (input: {
    description: string;
    amountMinor: number;
    category: Expense['category'];
    paidBy: UserId;
    participantIds: UserId[];
    groupId: string | null;
    fixedShares?: Partial<Record<UserId, number>>;
  }) => call<Expense>('POST', '/api/expenses', input),
  deleteExpense: (id: string) => call<void>('DELETE', `/api/expenses/${encodeURIComponent(id)}`),
  settleUp: (input: {
    withUserId: UserId;
    amountMinor: number;
    direction: 'i_paid' | 'they_paid';
  }) => call<Settlement>('POST', '/api/settlements', input),
  updateProfile: (input: {
    name?: string;
    upiId?: string | null;
    monthlyBudgetMinor?: number | null;
  }) => call<User>('PATCH', '/api/me', input),
  deleteAccount: () => call<void>('DELETE', '/api/me'),
  removeFriend: (id: UserId) => call<void>('DELETE', `/api/friends/${encodeURIComponent(id)}`),
  leaveGroup: (id: string) =>
    call<{ name: string; deleted: boolean }>('POST', `/api/groups/${encodeURIComponent(id)}/leave`),
};

/**
 * Everything the signed-in person can see, loaded once and shared by every page. Changes go
 * through `mutate`, which reloads the ledger after the server agrees.
 */
export function useLedger() {
  const data = useState<Ledger | null>('ledger', () => null);
  const error = useState<ApiError | null>('ledger-error', () => null);
  const pending = useState('ledger-pending', () => false);

  async function refresh() {
    pending.value = true;
    try {
      data.value = await api.ledger();
      error.value = null;
    } catch (e) {
      error.value =
        e instanceof ApiError ? e : new ApiError('Something went wrong. Try again.', 'server');
    } finally {
      pending.value = false;
    }
  }
  if (import.meta.client && !data.value && !pending.value && !error.value) void refresh();

  /**
   * Runs a change, then reloads the ledger. By default it returns as soon as the server has
   * agreed, and the page catches up a moment later; `wait` holds on until the reload is in,
   * for a change that opens what it made.
   */
  async function mutate<T>(run: () => Promise<T>, { wait = false } = {}) {
    const result = await run();
    const reload = refresh();
    if (wait) await reload;
    return result;
  }

  return { data, error, pending, refresh, mutate };
}

const STORE = 'settings:currency:v1';
/** One currency for every amount, kept in this browser (the phone keeps its own). */
export function useCurrency() {
  const code = useState<CurrencyCode>('currency', () => {
    if (import.meta.server) return 'INR';
    const saved = localStorage.getItem(STORE);
    return saved === 'USD' || saved === 'INR' ? saved : 'INR';
  });
  const set = (next: CurrencyCode) => {
    code.value = next;
    localStorage.setItem(STORE, next);
  };
  const money = (minor: number) => formatMoney(minor, code.value);
  return { code, set, money };
}

/** A short confirmation at the bottom of the window that names what happened: "Expense deleted". */
export function useToast() {
  const message = useState<{ id: number; text: string } | null>('toast', () => null);
  const show = (text: string) => {
    const id = Date.now();
    message.value = { id, text };
    setTimeout(() => {
      if (message.value?.id === id) message.value = null;
    }, 2600);
  };
  return { message, show };
}

export type SheetName =
  'add' | 'expense' | 'settle' | 'group' | 'members' | 'code' | 'scan' | 'wish' | 'bought';

/**
 * Sheets (add an expense, settle, a code…) open over the page as dialogs, named in the URL
 * (?sheet=add&group=…), so the browser's back button closes them and a link can open one.
 */
export function useSheet() {
  const route = useRoute();
  const router = useRouter();
  const name = computed(() => (route.query.sheet as SheetName | undefined) ?? null);
  const param = (key: string) => {
    const v = route.query[key];
    return typeof v === 'string' ? v : undefined;
  };
  function open(sheet: SheetName, params: Record<string, string> = {}) {
    const query = { ...route.query, sheet, ...params };
    void router.push({ query, state: { sheet: true } });
  }
  function close() {
    if (history.state?.sheet) router.back();
    else {
      const { sheet: _s, expense: _e, group: _g, friend: _f, wish: _w, ...rest } = route.query;
      void router.replace({ query: rest });
    }
  }
  return { name, param, open, close };
}

/**
 * A scanned or typed code opens the confirm step (/app/connect/<CODE>), which shows who or what
 * it leads to before anything connects.
 */
export function useConnectFlow() {
  const problem = ref<string | null>(null);
  async function run(raw: string) {
    problem.value = null;
    const code = parseConnectCode(raw);
    if (!code) {
      problem.value = 'That isn’t a Sober Spend code. Codes look like U-7KQ2MX or G-FLAT4B.';
      return false;
    }
    await navigateTo(`/app/connect/${code}`, { replace: true });
    return true;
  }
  return { run, problem };
}
