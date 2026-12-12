import type { AuthProvider, Session } from '@/features/session/session';
import type {
  Category,
  Expense,
  Group,
  GroupId,
  Ledger,
  Settlement,
  User,
  UserId,
} from '@/domain/types';

export class ApiError extends Error {
  constructor(
    message: string,
    readonly code: 'not_found' | 'invalid' | 'unauthorized' | 'conflict',
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

export type NewExpense = {
  description: string;
  amountMinor: number;
  category: Category;
  paidBy: UserId;
  participantIds: UserId[];
  groupId: GroupId | null;
  /** Exact amounts for some participants; everyone else shares the rest equally. */
  fixedShares?: Partial<Record<UserId, number>>;
};

export type ConnectResult = { kind: 'friend'; user: User } | { kind: 'group'; group: Group };

/**
 * The contract between the app and its backend. Screens only talk to this interface,
 * so the mock implementation can be replaced by a real server without UI changes.
 */
export interface Api {
  signIn(input: { provider: AuthProvider; name: string }): Promise<Session>;
  signOut(): Promise<void>;
  /** Everything the signed-in user can see. Small enough to sync in one request. */
  getLedger(): Promise<Ledger>;
  updateProfile(input: { name: string }): Promise<User>;
  /** Connect by a scanned or typed code: add a friend (U-…) or join a group (G-…). */
  connect(code: string): Promise<ConnectResult>;
  createGroup(input: { name: string; memberIds: UserId[] }): Promise<Group>;
  addExpense(input: NewExpense): Promise<Expense>;
  deleteExpense(id: string): Promise<void>;
  settleUp(input: {
    withUserId: UserId;
    amountMinor: number;
    direction: 'i_paid' | 'they_paid';
  }): Promise<Settlement>;
}
