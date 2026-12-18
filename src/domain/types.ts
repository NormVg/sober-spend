/**
 * Core domain model. Shared by the API layer and the UI.
 * All money values are integer minor units (paise / cents) — never floats.
 */

export type UserId = string;
export type GroupId = string;

export type User = {
  id: UserId;
  name: string;
  /** Public friend code, encoded in the user's QR. */
  code: string;
  /** Profile photo (from their Google account), if they have one. */
  image?: string | null;
  /** The UPI ID friends pay them at, if they've added one. Older servers leave it out. */
  upiId?: string | null;
  /** Your monthly budget in minor units. Only on `ledger.me`; never sent for anyone else. */
  monthlyBudgetMinor?: number | null;
};

export type Group = {
  id: GroupId;
  name: string;
  memberIds: UserId[];
  /** Public invite code, encoded in the group's QR. */
  inviteCode: string;
  createdBy: UserId;
  createdAt: string;
};

export const CATEGORIES = ['food', 'travel', 'stay', 'fun', 'bills', 'shopping', 'other'] as const;
export type Category = (typeof CATEGORIES)[number];

export type Split = { userId: UserId; shareMinor: number };

export type Expense = {
  id: string;
  description: string;
  amountMinor: number;
  category: Category;
  paidBy: UserId;
  /** Shares always sum to `amountMinor`. A personal expense has one split: the payer. */
  splits: Split[];
  /** `null` for expenses outside any group (personal or directly with friends). */
  groupId: GroupId | null;
  createdBy: UserId;
  createdAt: string;
};

/** A repayment: `fromId` paid `toId`. */
export type Settlement = {
  id: string;
  fromId: UserId;
  toId: UserId;
  amountMinor: number;
  groupId: GroupId | null;
  createdAt: string;
};

/** What happened, for the person it happened to: an expense landed, a group gained
 * someone, or a payment between you two was recorded. `readAt` is null until seen. */
export type NotificationKind = 'expense' | 'edit' | 'delete' | 'member' | 'settle';
export type Notification = {
  id: string;
  kind: NotificationKind;
  /** Who did it; never the recipient. */
  actorId: UserId;
  groupId: GroupId | null;
  expenseId: string | null;
  amountMinor: number | null;
  createdAt: string;
  readAt: string | null;
};

/** Everything the signed-in user is allowed to see. */
export type Ledger = {
  me: User;
  users: Record<UserId, User>;
  /** Everyone I can split with: direct friends plus everyone in my groups. */
  friendIds: UserId[];
  /** Only the people I added directly (by code). These are the ones I can remove. */
  directFriendIds: UserId[];
  groups: Group[];
  expenses: Expense[];
  settlements: Settlement[];
};

export function isPersonal(expense: Expense): boolean {
  return (
    expense.groupId === null &&
    expense.splits.length === 1 &&
    expense.splits[0]?.userId === expense.paidBy
  );
}

/** What an expense is called when nobody said what it was for: the name of its kind. */
const KIND_NAMES: Record<Category, string> = {
  food: 'Food',
  travel: 'Travel',
  stay: 'Stay',
  fun: 'Fun',
  bills: 'Bills',
  shopping: 'Shopping',
  other: 'Expense',
};

/** The name an expense is saved under: what you typed, or its kind when you typed nothing. */
export function expenseName(description: string | undefined, category: Category): string {
  return description?.trim() || KIND_NAMES[category];
}
