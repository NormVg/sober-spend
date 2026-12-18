import { and, asc, eq, isNull, lte, ne, or } from 'drizzle-orm';
import { z } from 'zod';

import { splitEqually } from '#domain/balances';
import {
  addDays,
  isDay,
  missedRenewals,
  nextRenewal,
  parseDay,
  type Day,
} from '#domain/subscriptions';
import { CATEGORIES, type Category, type Every, type Subscription } from '#domain/types';

import { db } from '../db/client';
import { expense, expenseSplit, groupMember, subscription } from '../db/schema';
import { newId } from './codes';
import { apiError, one } from './errors';
import { MAX_AMOUNT_MINOR } from './limits';
import { notify } from './notifications';

/**
 * Subscriptions: private to their owner, each renewal recorded as an ordinary expense.
 *
 * The one rule that matters: a renewal is recorded only by the request that moved `nextOn`
 * past it, with a conditional update (`where next_on = <the date it saw>`) in the same
 * transaction as the expense. Two requests racing for one renewal (two devices opening the app
 * at once) can't both win it, so it's never recorded twice.
 */

type Row = typeof subscription.$inferSelect;

export function toSubscription(row: Row): Subscription {
  return {
    id: row.id,
    name: row.name,
    amountMinor: row.amountMinor,
    category: row.category as Category,
    every: row.every as Every,
    anchorDay: row.anchorDay,
    nextOn: row.nextOn,
    auto: row.auto,
    paused: row.paused,
    groupId: row.groupId,
    createdAt: row.createdAt.toISOString(),
  };
}

/** Today's date where the people using Sober Spend are: India. */
export function serverToday(now = new Date()): Day {
  // en-CA writes dates as YYYY-MM-DD.
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(now);
}

/**
 * The person's own today, as their phone sends it. Trusted only within a day of the server's
 * UTC date (every time zone is), so a wrong clock can't record next month's renewals now.
 */
export function todayFor(sent: unknown, now = new Date()): Day {
  if (typeof sent === 'string' && isDay(sent)) {
    const utc = now.toISOString().slice(0, 10);
    if (sent >= addDays(utc, -1) && sent <= addDays(utc, 1)) return sent;
  }
  return serverToday(now);
}

const amount = z
  .number({ error: 'Enter an amount above zero.' })
  .int('Amounts are whole paise/cents.')
  .min(1, 'Enter an amount above zero.')
  .max(MAX_AMOUNT_MINOR, 'That amount is too large.');
const day = z.string().refine(isDay, 'Pick the next renewal date.');
const name = z.string().trim().min(1, 'Name it: Netflix, the gym…').max(60, 'Keep it under 60.');

export const SubscriptionInput = z.object({
  name,
  amountMinor: amount,
  category: z.enum(CATEGORIES, 'Pick a kind.'),
  every: z.enum(['month', 'year'], 'Pick monthly or yearly.'),
  nextOn: day,
  /** The day of the month it renews on. Left out: the next renewal's day. */
  anchorDay: z.number().int().min(1).max(31).optional(),
  auto: z.boolean().default(true),
  groupId: z.string().min(1).nullable().default(null),
});
export type SubscriptionInput = z.input<typeof SubscriptionInput>;

export const SubscriptionPatch = z
  .object({
    name: name.optional(),
    amountMinor: amount.optional(),
    category: z.enum(CATEGORIES, 'Pick a kind.').optional(),
    every: z.enum(['month', 'year'], 'Pick monthly or yearly.').optional(),
    nextOn: day.optional(),
    anchorDay: z.number().int().min(1).max(31).optional(),
    auto: z.boolean().optional(),
    paused: z.boolean().optional(),
    groupId: z.string().min(1).nullable().optional(),
  })
  .refine((p) => Object.values(p).some((v) => v !== undefined), {
    message: 'No changes to save.',
  });
export type SubscriptionPatch = z.input<typeof SubscriptionPatch>;

async function isMember(me: string, groupId: string): Promise<boolean> {
  const [row] = await db
    .select({ userId: groupMember.userId })
    .from(groupMember)
    .where(and(eq(groupMember.groupId, groupId), eq(groupMember.userId, me)));
  return !!row;
}

async function mine(me: string, id: string): Promise<Row> {
  const [row] = await db
    .select()
    .from(subscription)
    .where(and(eq(subscription.id, id), eq(subscription.userId, me)));
  // Someone else's is the same as none: it isn't yours to know about.
  if (!row) throw apiError('not_found', 'That subscription is already gone.');
  return row;
}

export async function listSubscriptions(me: string): Promise<Subscription[]> {
  const rows = await db
    .select()
    .from(subscription)
    .where(eq(subscription.userId, me))
    .orderBy(asc(subscription.nextOn), asc(subscription.name));
  return rows.map(toSubscription);
}

export async function createSubscription(
  me: string,
  raw: SubscriptionInput,
): Promise<Subscription> {
  const input = SubscriptionInput.parse(raw);
  if (input.groupId && !(await isMember(me, input.groupId)))
    throw apiError('not_found', 'You’re not in that group anymore.');
  const row = one(
    await db
      .insert(subscription)
      .values({
        id: newId('sub'),
        userId: me,
        name: input.name,
        amountMinor: input.amountMinor,
        category: input.category,
        every: input.every,
        anchorDay: input.anchorDay ?? parseDay(input.nextOn)?.d ?? 1,
        nextOn: input.nextOn,
        auto: input.auto,
        groupId: input.groupId,
      })
      .returning(),
  );
  return toSubscription(row);
}

export async function updateSubscription(
  me: string,
  id: string,
  raw: SubscriptionPatch,
): Promise<Subscription> {
  const patch = SubscriptionPatch.parse(raw);
  await mine(me, id);
  if (patch.groupId && !(await isMember(me, patch.groupId)))
    throw apiError('not_found', 'You’re not in that group anymore.');
  // A new renewal date carries its day of the month, unless one is given.
  const anchorDay =
    patch.anchorDay ?? (patch.nextOn ? (parseDay(patch.nextOn)?.d ?? undefined) : undefined);
  const row = one(
    await db
      .update(subscription)
      .set({
        ...(patch.name !== undefined && { name: patch.name }),
        ...(patch.amountMinor !== undefined && { amountMinor: patch.amountMinor }),
        ...(patch.category !== undefined && { category: patch.category }),
        ...(patch.every !== undefined && { every: patch.every }),
        ...(patch.nextOn !== undefined && { nextOn: patch.nextOn }),
        ...(anchorDay !== undefined && { anchorDay }),
        ...(patch.auto !== undefined && { auto: patch.auto }),
        ...(patch.paused !== undefined && { paused: patch.paused }),
        ...(patch.groupId !== undefined && { groupId: patch.groupId }),
      })
      .where(and(eq(subscription.id, id), eq(subscription.userId, me)))
      .returning(),
  );
  return toSubscription(row);
}

export async function deleteSubscription(me: string, id: string): Promise<{ name: string }> {
  const row = await mine(me, id);
  await db.delete(subscription).where(and(eq(subscription.id, id), eq(subscription.userId, me)));
  return { name: row.name };
}

/**
 * Records one renewal (`on`) as an expense and moves `nextOn` past it, in one transaction.
 * The update only matches while `nextOn` is still `on`: whoever moves it first records it, and
 * everyone else gets null and records nothing.
 *
 * Paid by me; personal, or split equally among the group's members as they are now. Out of the
 * group (or the group gone), it's personal.
 */
async function recordOnce(
  me: string,
  sub: Row,
  on: Day,
  today: Day,
): Promise<{ sub: Row; expenseId: string } | null> {
  const next = nextRenewal(on, sub.every as Every, sub.anchorDay);
  const result = await db.transaction(async (tx) => {
    const [advanced] = await tx
      .update(subscription)
      .set({ nextOn: next })
      .where(
        and(eq(subscription.id, sub.id), eq(subscription.userId, me), eq(subscription.nextOn, on)),
      )
      .returning();
    if (!advanced) return null;

    const members = advanced.groupId
      ? (
          await tx
            .select({ userId: groupMember.userId })
            .from(groupMember)
            .where(eq(groupMember.groupId, advanced.groupId))
            .orderBy(asc(groupMember.joinedAt))
        ).map((m) => m.userId)
      : [];
    const inGroup = members.includes(me);
    const participants = inGroup ? members : [me];
    const splits = splitEqually(advanced.amountMinor, participants);

    const expenseId = newId('exp');
    await tx.insert(expense).values({
      id: expenseId,
      description: advanced.name,
      amountMinor: advanced.amountMinor,
      category: advanced.category,
      paidBy: me,
      groupId: inGroup ? advanced.groupId : null,
      createdBy: me,
      // A renewal missed while away lands on its own day, so it counts in the right month.
      ...(on !== today && { createdAt: new Date(`${on}T12:00:00+05:30`) }),
    });
    await tx.insert(expenseSplit).values(splits.map((s) => ({ expenseId, ...s })));
    return { sub: advanced, expenseId, groupId: inGroup ? advanced.groupId : null, splits };
  });
  if (!result) return null;

  // The rest of the group hears about it like any expense.
  await notify(
    result.splits.map((s) => ({
      userId: s.userId,
      kind: 'expense' as const,
      actorId: me,
      groupId: result.groupId,
      expenseId: result.expenseId,
      amountMinor: result.sub.amountMinor,
    })),
  );
  return { sub: result.sub, expenseId: result.expenseId };
}

/** "Add it": records the renewal that's next and moves on to the one after. */
export async function recordRenewal(
  me: string,
  id: string,
  today: Day = serverToday(),
): Promise<Subscription> {
  const sub = await mine(me, id);
  const done = await recordOnce(me, sub, sub.nextOn, today);
  if (!done) throw apiError('conflict', 'That renewal was already added or skipped.');
  return toSubscription(done.sub);
}

/** "Skip": moves on to the next renewal without recording this one. */
export async function skipRenewal(me: string, id: string): Promise<Subscription> {
  const sub = await mine(me, id);
  const [row] = await db
    .update(subscription)
    .set({ nextOn: nextRenewal(sub.nextOn, sub.every as Every, sub.anchorDay) })
    .where(
      and(
        eq(subscription.id, id),
        eq(subscription.userId, me),
        eq(subscription.nextOn, sub.nextOn),
      ),
    )
    .returning();
  if (!row) throw apiError('conflict', 'That renewal was already added or skipped.');
  return toSubscription(row);
}

/**
 * Catches up my subscriptions, run when the app loads the ledger (there is no cron):
 * - "Add it for me": every renewal that came by today is recorded, up to 12 each, and I'm told
 *   about each ("Netflix renewed · ₹649 added").
 * - "Ask me first": a renewal that came is announced once ("Netflix renews today"), however
 *   often the app opens, and waits for Add it or Skip.
 * Paused ones are left alone. Safe to run from two requests at once.
 */
export async function catchUpSubscriptions(me: string, today: Day): Promise<void> {
  const due = await db
    .select()
    .from(subscription)
    .where(
      and(
        eq(subscription.userId, me),
        eq(subscription.paused, false),
        lte(subscription.nextOn, today),
      ),
    );

  for (const sub of due) {
    if (sub.auto) {
      for (const on of missedRenewals(
        { ...sub, every: sub.every as Every, paused: false },
        today,
      )) {
        const done = await recordOnce(me, sub, on, today);
        // Someone else got there first: they record the rest too.
        if (!done) break;
        await notify([
          {
            userId: me,
            kind: 'renewed',
            actorId: me,
            groupId: done.sub.groupId,
            expenseId: done.expenseId,
            amountMinor: sub.amountMinor,
            label: sub.name,
          },
        ]);
      }
      continue;
    }

    // Once per renewal date: only the request that marks it asked tells me.
    const [asked] = await db
      .update(subscription)
      .set({ askedOn: sub.nextOn })
      .where(
        and(
          eq(subscription.id, sub.id),
          eq(subscription.nextOn, sub.nextOn),
          or(isNull(subscription.askedOn), ne(subscription.askedOn, sub.nextOn)),
        ),
      )
      .returning({ id: subscription.id });
    if (!asked) continue;
    await notify([
      {
        userId: me,
        kind: 'due',
        actorId: me,
        groupId: sub.groupId,
        amountMinor: sub.amountMinor,
        label: sub.name,
      },
    ]);
  }
}
