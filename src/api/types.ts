import type {
  Category,
  ConnectPreview,
  Expense,
  Group,
  GroupId,
  Ledger,
  Notification,
  Settlement,
  Subscription,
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

export type { ConnectPreview };

/** What connecting did: a friend added, a group joined, or a request sent to a group that asks first. */
export type ConnectResult =
  | { kind: 'friend'; user: User }
  | { kind: 'group'; group: Group }
  | { kind: 'request'; group: { name: string } };

/** A new subscription. `anchorDay` left out: the next renewal's day of the month. */
export type NewSubscription = Pick<
  Subscription,
  'name' | 'amountMinor' | 'category' | 'every' | 'nextOn' | 'auto' | 'groupId'
> & { anchorDay?: number };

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
  /** Who or what a code leads to, without connecting. */
  previewCode(code: string): Promise<ConnectPreview>;
  /**
   * Connect by a scanned or typed code: add a friend (U-…) or join a group (G-…). `request`
   * asks to join a group that asks first; without it such a group refuses.
   */
  connect(input: { code: string; request?: boolean }): Promise<ConnectResult>;
  createGroup(input: { name: string; memberIds: UserId[] }): Promise<Group>;
  /** Adds people you're connected to straight into a group; returns it as it now stands. */
  addGroupMembers(input: { groupId: GroupId; userIds: UserId[] }): Promise<Group>;
  addExpense(input: NewExpense): Promise<Expense>;
  /** Changes one the caller added: same rules as adding, and everyone touched hears. */
  editExpense(input: NewExpense & { id: string }): Promise<Expense>;
  deleteExpense(id: string): Promise<void>;
  /** Removes a direct friend; refused while money is open between you outside groups. */
  removeFriend(id: UserId): Promise<void>;
  /** Whether new people need someone in the group to let them in. Its maker decides. */
  setAskBeforeJoin(input: { groupId: GroupId; askBeforeJoin: boolean }): Promise<Group>;
  /** Lets in someone who asked to join; returns the group as it now stands. */
  acceptJoinRequest(input: { groupId: GroupId; userId: UserId }): Promise<Group>;
  /** Turns a request down. The person isn't told. */
  declineJoinRequest(input: { groupId: GroupId; userId: UserId }): Promise<void>;
  /** Leaves a group; refused while your balance in it isn't zero. The last one out deletes it. */
  leaveGroup(id: GroupId): Promise<{ name: string; deleted: boolean }>;
  settleUp(input: {
    withUserId: UserId;
    amountMinor: number;
    direction: 'i_paid' | 'they_paid';
    /** What it was for, up to 80 characters. */
    note?: string | null;
  }): Promise<Settlement>;
  /**
   * An expense I added between two people, where one paid it all for the other, becomes
   * money given (a payment) in one step. Balances stay; spending drops.
   */
  expenseToPayment(id: string): Promise<Settlement>;
  addSubscription(input: NewSubscription): Promise<Subscription>;
  /** Any field alone: pause or resume, change the amount, the date… */
  editSubscription(
    input: Partial<NewSubscription> & { id: string; paused?: boolean },
  ): Promise<Subscription>;
  deleteSubscription(id: string): Promise<void>;
  /** "Add it": records the next renewal as an expense and moves on. */
  recordSubscription(id: string): Promise<Subscription>;
  /** "Skip": moves on to the next renewal without recording this one. */
  skipSubscription(id: string): Promise<Subscription>;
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
