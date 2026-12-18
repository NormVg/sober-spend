import type {
  Category,
  Expense,
  Group,
  GroupId,
  Ledger,
  Notification,
  Settlement,
  User,
  UserId,
} from '@/domain/types';
import type { WishlistItem } from '@/domain/wishlist';

export type ApiErrorCode =
  | 'not_found'
  | 'invalid'
  | 'unauthorized'
  | 'forbidden'
  | 'conflict'
  | 'rate_limited'
  | 'network'
  | 'server';

/** A failed request. `message` is written for the person using the app: show it as-is. */
export class ApiError extends Error {
  constructor(
    message: string,
    readonly code: ApiErrorCode,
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
 * The contract between the app and the Sober Spend server (server/api/*). Screens only talk
 * to this interface. Sign-in and sign-out go through Better Auth (`src/lib/auth-client.ts`).
 */
export interface Api {
  /** Everything the signed-in user can see. Small enough to sync in one request. */
  getLedger(): Promise<Ledger>;
  /** Any field alone; a null or empty `upiId`, or a null `monthlyBudgetMinor`, removes it. */
  updateProfile(input: {
    name?: string;
    upiId?: string | null;
    monthlyBudgetMinor?: number | null;
  }): Promise<User>;
  /** Erase the account: personal data goes; shared history stays as “Deleted user”. */
  deleteAccount(): Promise<void>;
  /** Connect by a scanned or typed code: add a friend (U-…) or join a group (G-…). */
  connect(code: string): Promise<ConnectResult>;
  createGroup(input: { name: string; memberIds: UserId[] }): Promise<Group>;
  /** Adds people you're connected to straight into a group; returns it as it now stands. */
  addGroupMembers(input: { groupId: GroupId; userIds: UserId[] }): Promise<Group>;
  addExpense(input: NewExpense): Promise<Expense>;
  /** Changes one the caller added: same rules as adding, and everyone touched hears. */
  editExpense(input: NewExpense & { id: string }): Promise<Expense>;
  deleteExpense(id: string): Promise<void>;
  /** Removes a direct friend; refused while money is open between you outside groups. */
  removeFriend(id: UserId): Promise<void>;
  /** Leaves a group; refused while your balance in it isn't zero. The last one out deletes it. */
  leaveGroup(id: GroupId): Promise<{ name: string; deleted: boolean }>;
  settleUp(input: {
    withUserId: UserId;
    amountMinor: number;
    direction: 'i_paid' | 'they_paid';
  }): Promise<Settlement>;
  /** What happened lately, newest first, with how many are still unread. */
  getNotifications(): Promise<{ notifications: Notification[]; unread: number }>;
  /** The page was open, so everything of mine is seen. */
  markNotificationsRead(): Promise<void>;
  /** My wishlist, newest first. Private: only ever mine. */
  getWishlist(): Promise<WishlistItem[]>;
  addWish(input: NewWish): Promise<WishlistItem>;
  /** Any field alone; a null price or link removes it. */
  editWish(input: Partial<NewWish> & { id: string }): Promise<WishlistItem>;
  removeWish(id: string): Promise<void>;
}

export type NewWish = { name: string; priceMinor: number | null; link: string | null };
