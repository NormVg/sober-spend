import { and, desc, eq, isNull, sql } from 'drizzle-orm';

import type { Notification, NotificationKind } from '#domain/types';

import { db } from '../db/client';
import { notification } from '../db/schema';
import { newId } from './codes';

/** The most anyone needs in one pull: a page of what happened, newest first. */
const PAGE = 50;

type NewNotification = {
  userId: string;
  kind: NotificationKind;
  actorId: string;
  groupId?: string | null;
  expenseId?: string | null;
  amountMinor?: number | null;
  label?: string | null;
};

/** Kinds about your own subscriptions: you're both the actor and the one told. */
const SELF_KINDS = new Set<NotificationKind>(['renewed', 'due']);

/**
 * What happened while you were away. Written where the thing happened, read by the person
 * it happened to: never a row for the person who did it, except about their own subscriptions.
 *
 * Called after the change itself is saved, so it never fails the request: an error here would
 * tell the app the change didn't happen, and a retry would make it twice. It's logged instead.
 */
export async function notify(rows: NewNotification[]): Promise<void> {
  const clean = rows.filter((r) => r.userId !== r.actorId || SELF_KINDS.has(r.kind));
  if (clean.length === 0) return;
  try {
    await db
      .insert(notification)
      .values(
        clean.map((r) => ({
          id: newId('ntf'),
          userId: r.userId,
          kind: r.kind,
          actorId: r.actorId,
          groupId: r.groupId ?? null,
          expenseId: r.expenseId ?? null,
          amountMinor: r.amountMinor ?? null,
          label: r.label ?? null,
        })),
      )
      .onConflictDoNothing();
  } catch (error) {
    console.error('[notify] %s by %s not recorded', clean[0]?.kind, clean[0]?.actorId, error);
  }
}

/** The newest notifications for one person, with how many are still unread. */
export async function notificationsFor(me: string): Promise<{
  notifications: Notification[];
  unread: number;
}> {
  const [rows, [unread]] = await Promise.all([
    db
      .select()
      .from(notification)
      .where(eq(notification.userId, me))
      .orderBy(desc(notification.createdAt))
      .limit(PAGE),
    db
      .select({ count: sql<number>`count(*)::int` })
      .from(notification)
      .where(and(eq(notification.userId, me), isNull(notification.readAt))),
  ]);
  return {
    notifications: rows.map((r) => ({
      id: r.id,
      kind: r.kind as NotificationKind,
      actorId: r.actorId,
      groupId: r.groupId,
      expenseId: r.expenseId,
      amountMinor: r.amountMinor,
      label: r.label,
      createdAt: r.createdAt.toISOString(),
      readAt: r.readAt?.toISOString() ?? null,
    })),
    unread: unread?.count ?? 0,
  };
}

/** Marks everything of theirs as seen; opening the page is enough of a signal. */
export async function markAllRead(me: string): Promise<void> {
  await db
    .update(notification)
    .set({ readAt: new Date() })
    .where(and(eq(notification.userId, me), isNull(notification.readAt)));
}
