import { sql } from 'drizzle-orm';
import {
  boolean,
  check,
  index,
  integer,
  pgTable,
  primaryKey,
  text,
  timestamp,
} from 'drizzle-orm/pg-core';

import { user } from './auth-schema';

export * from './auth-schema';

/** Undirected friendship, stored once with userA < userB. */
export const friendship = pgTable(
  'friendship',
  {
    userA: text()
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    userB: text()
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    createdAt: timestamp({ withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.userA, t.userB] }),
    index('friendship_user_b_idx').on(t.userB),
    check('friendship_ordered', sql`${t.userA} < ${t.userB}`),
  ],
);

export const group = pgTable('group', {
  id: text().primaryKey(),
  name: text().notNull(),
  /** Public invite code (G-…), encoded in the group's QR. */
  inviteCode: text().notNull().unique(),
  createdBy: text()
    .notNull()
    .references(() => user.id),
  createdAt: timestamp({ withTimezone: true }).defaultNow().notNull(),
  /** On: a scanned code sends a request, and someone already in the group lets them in. */
  askBeforeJoin: boolean().notNull().default(false),
});

export const groupMember = pgTable(
  'group_member',
  {
    groupId: text()
      .notNull()
      .references(() => group.id, { onDelete: 'cascade' }),
    userId: text()
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    joinedAt: timestamp({ withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.groupId, t.userId] }),
    index('group_member_user_idx').on(t.userId),
  ],
);

/** Someone who scanned a group's code while it asks first, waiting for a member to decide. */
export const groupJoinRequest = pgTable(
  'group_join_request',
  {
    groupId: text()
      .notNull()
      .references(() => group.id, { onDelete: 'cascade' }),
    userId: text()
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    createdAt: timestamp({ withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.groupId, t.userId] }),
    index('group_join_request_user_idx').on(t.userId),
  ],
);

/** Money is integer minor units (paise / cents), never floats. */
export const expense = pgTable(
  'expense',
  {
    id: text().primaryKey(),
    description: text().notNull(),
    amountMinor: integer().notNull(),
    category: text().notNull(),
    paidBy: text()
      .notNull()
      .references(() => user.id),
    /** null for expenses outside any group (personal, or directly with friends). */
    groupId: text().references(() => group.id, { onDelete: 'cascade' }),
    createdBy: text()
      .notNull()
      .references(() => user.id),
    createdAt: timestamp({ withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [
    index('expense_group_idx').on(t.groupId),
    index('expense_paid_by_idx').on(t.paidBy),
    check('expense_amount_positive', sql`${t.amountMinor} > 0`),
  ],
);

/** Shares always sum to the expense amount (enforced by the API with splitWithFixed). */
export const expenseSplit = pgTable(
  'expense_split',
  {
    expenseId: text()
      .notNull()
      .references(() => expense.id, { onDelete: 'cascade' }),
    userId: text()
      .notNull()
      .references(() => user.id),
    shareMinor: integer().notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.expenseId, t.userId] }),
    index('expense_split_user_idx').on(t.userId),
    check('expense_split_share_nonnegative', sql`${t.shareMinor} >= 0`),
  ],
);

/** Money given: fromId gave toId (paid back, or lent). Never spending. */
export const settlement = pgTable(
  'settlement',
  {
    id: text().primaryKey(),
    fromId: text()
      .notNull()
      .references(() => user.id),
    toId: text()
      .notNull()
      .references(() => user.id),
    amountMinor: integer().notNull(),
    groupId: text().references(() => group.id, { onDelete: 'cascade' }),
    /** What it was for ("Rent share"), up to 80 characters; null when nobody said. */
    note: text(),
    createdBy: text()
      .notNull()
      .references(() => user.id),
    createdAt: timestamp({ withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [
    index('settlement_from_idx').on(t.fromId),
    index('settlement_to_idx').on(t.toId),
    check('settlement_amount_positive', sql`${t.amountMinor} > 0`),
    check('settlement_different_people', sql`${t.fromId} <> ${t.toId}`),
    check('settlement_note_length', sql`char_length(${t.note}) <= 80`),
  ],
);

/**
 * Something that renews (Netflix, the gym), private to its owner even when it's for a group.
 * Each renewal records an ordinary expense. `nextOn` only moves forward with a conditional
 * update (`where next_on = <the date seen>`), so one renewal is never recorded twice.
 */
export const subscription = pgTable(
  'subscription',
  {
    id: text().primaryKey(),
    userId: text()
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    name: text().notNull(),
    amountMinor: integer().notNull(),
    category: text().notNull(),
    /** 'month' | 'year' */
    every: text().notNull(),
    /** The day of the month it renews on, 1–31; short months take their last day. */
    anchorDay: integer().notNull(),
    /** The next renewal: a local calendar date, YYYY-MM-DD. */
    nextOn: text().notNull(),
    /** "Add it for me". Off: "Ask me first". */
    auto: boolean().default(true).notNull(),
    paused: boolean().default(false).notNull(),
    /** Split equally in this group; the group going makes it personal. */
    groupId: text().references(() => group.id, { onDelete: 'set null' }),
    /** The renewal date an "Ask me first" notice went out for, so each goes once. */
    askedOn: text(),
    createdAt: timestamp({ withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [
    index('subscription_user_idx').on(t.userId),
    check('subscription_amount_positive', sql`${t.amountMinor} > 0`),
    check('subscription_anchor_day', sql`${t.anchorDay} between 1 and 31`),
    check('subscription_every', sql`${t.every} in ('month', 'year')`),
    check('subscription_name_length', sql`char_length(${t.name}) between 1 and 60`),
  ],
);

/**
 * What happened while you were away: someone added an expense in a group you're in, put
 * you in a group, or recorded a payment between you. One row per recipient; the actor is
 * never the recipient. `readAt` is null until they've seen it.
 */
export const notification = pgTable(
  'notification',
  {
    id: text().primaryKey(),
    userId: text()
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    kind: text().notNull(),
    actorId: text()
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    groupId: text().references(() => group.id, { onDelete: 'cascade' }),
    /** Kept when the expense goes: the row's own words survive, the link clears. */
    expenseId: text().references(() => expense.id, { onDelete: 'set null' }),
    amountMinor: integer(),
    /** Words that outlive what they point at: a subscription's name. */
    label: text(),
    createdAt: timestamp({ withTimezone: true }).defaultNow().notNull(),
    readAt: timestamp({ withTimezone: true }),
  },
  (t) => [
    index('notification_user_idx').on(t.userId, t.createdAt),
    // Your own subscriptions are the one thing you're told about that you did yourself.
    check(
      'notification_actor_not_recipient',
      sql`${t.userId} <> ${t.actorId} or ${t.kind} in ('renewed', 'due')`,
    ),
  ],
);

/**
 * Something you want to buy later. Private to its owner: never in the ledger others load,
 * never shown to friends, and not served to AI apps.
 */
export const wishlistItem = pgTable(
  'wishlist_item',
  {
    id: text().primaryKey(),
    userId: text()
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    name: text().notNull(),
    /** null when you don't know the price yet. */
    priceMinor: integer(),
    /** An http(s) address, when you saved where to buy it. */
    link: text(),
    createdAt: timestamp({ withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [
    index('wishlist_item_user_idx').on(t.userId, t.createdAt),
    check('wishlist_item_price_positive', sql`${t.priceMinor} > 0`),
  ],
);
