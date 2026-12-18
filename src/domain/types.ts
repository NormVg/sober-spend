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
  /** On: scanning the code sends a request, and someone in the group lets them in. */
  askBeforeJoin: boolean;
};

/** Someone waiting to be let into a group I'm in. */
export type JoinRequest = {
  groupId: GroupId;
  user: User;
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
  /** What it was for, when someone said: "Rent share", "Paid back for Goa". Older servers leave it out. */
  note?: string | null;
  createdAt: string;
};

/** How often a subscription renews. */
export type Every = 'month' | 'year';

/**
 * Something that renews: Netflix, the gym, a phone plan. Private to its owner, even when it's
 * for a group; what it records is an ordinary expense, shared as usual.
 */
export type Subscription = {
  id: string;
  name: string;
  amountMinor: number;
  category: Category;
  every: Every;
  /** The day of the month it renews on (1–31), so 31 → 28 Feb → 31 Mar never drifts. */
  anchorDay: number;
  /** The next renewal, a local calendar date `YYYY-MM-DD`. */
  nextOn: string;
  /** "Add it for me": the server records each renewal itself. Otherwise it asks first. */
  auto: boolean;
  paused: boolean;
  /** Split equally in this group when it renews; `null` for just me. */
  groupId: GroupId | null;
  createdAt: string;
};

/** What happened, for the person it happened to: an expense landed, a group gained
 * someone, a payment between you two was recorded, someone asked to join a group you're in
 * (`request`), you were let into one (`joined`), or one of your subscriptions renewed
 * (`renewed`) or is due (`due`). `readAt` is null until seen. */
export type NotificationKind =
  | 'expense'
  | 'edit'
  | 'delete'
  | 'member'
  | 'settle'
  | 'request'
  | 'joined'
  /** One of my subscriptions renewed and was added for me. Its own actor and recipient. */
  | 'renewed'
  /** One of my "Ask me first" subscriptions renews today. Its own actor and recipient. */
  | 'due';
export type Notification = {
  id: string;
  kind: NotificationKind;
  /** Who did it; never the recipient, except for my own subscriptions (`renewed`, `due`). */
  actorId: UserId;
  groupId: GroupId | null;
  expenseId: string | null;
  amountMinor: number | null;
  /** Words that outlive what they point at: a subscription's name. */
  label?: string | null;
  createdAt: string;
  readAt: string | null;
};

/** A face in a group's preview: what a stranger holding the code may see, nothing more. */
export type PublicFace = { name: string; image: string | null };

/**
 * What a scanned or typed code leads to, before anything happens. A group's preview never
 * carries its id or its members' ids: the person looking may not be in it.
 */
export type ConnectPreview =
  | { kind: 'friend'; user: User; already: boolean }
  | {
      kind: 'group';
      group: { name: string; memberCount: number; people: PublicFace[] };
      already: boolean;
      /** The group asks before people join: scanning sends a request. */
      askFirst: boolean;
      /** You've already asked, and no one has decided yet. */
      requested: boolean;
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
  /** People waiting to join the groups I'm in, oldest first. */
  joinRequests: JoinRequest[];
  expenses: Expense[];
  settlements: Settlement[];
  /** My subscriptions only, never anyone else's. Older servers leave it out. */
  subscriptions?: Subscription[];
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
