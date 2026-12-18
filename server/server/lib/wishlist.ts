import { and, count, desc, eq } from 'drizzle-orm';
import { z } from 'zod';

import {
  MAX_WISH_LINK,
  MAX_WISH_NAME,
  MAX_WISHLIST_ITEMS,
  type WishlistItem,
} from '#domain/wishlist';

import { db } from '../db/client';
import { wishlistItem } from '../db/schema';
import { newId } from './codes';
import { apiError, one } from './errors';
import { MAX_AMOUNT_MINOR } from './limits';

/**
 * The wishlist: things you want to buy later. Every read and write is scoped to the signed-in
 * person, so someone else's item is simply not found. It never joins the ledger, friends never
 * see it, and the AI connector doesn't serve it.
 */

export const WISH_GONE = 'That’s no longer on your wishlist.';
const priceMessage = 'Enter a price above zero, or leave it empty.';
const linkMessage = 'Enter a web address that starts with https://';

const name = z
  .string({ error: 'Name what you want.' })
  .trim()
  .min(1, 'Name what you want.')
  .max(MAX_WISH_NAME, `Keep the name under ${MAX_WISH_NAME} characters.`);

const priceMinor = z
  .number({ error: priceMessage })
  .int('Prices are whole paise/cents.')
  .min(1, priceMessage)
  .max(MAX_AMOUNT_MINOR, 'That price is too large.')
  .nullable();

/** Only web addresses: an `http(s)` link is all the app will open. Empty removes it. */
const link = z
  .string({ error: linkMessage })
  .trim()
  .max(MAX_WISH_LINK, `Keep the link under ${MAX_WISH_LINK} characters.`)
  .nullable()
  .transform((value, ctx) => {
    if (value === null || value === '') return null;
    if (!z.url({ protocol: /^https?$/, hostname: z.regexes.domain }).safeParse(value).success) {
      ctx.addIssue({ code: 'custom', message: linkMessage });
      return z.NEVER;
    }
    return value;
  });

export const WishInput = z.object({
  name,
  priceMinor: priceMinor.optional().default(null),
  link: link.optional().default(null),
});
export type WishInput = z.input<typeof WishInput>;

/** Any field alone. */
export const WishChanges = z
  .object({ name: name.optional(), priceMinor: priceMinor.optional(), link: link.optional() })
  .refine((c) => c.name !== undefined || c.priceMinor !== undefined || c.link !== undefined, {
    message: 'No changes to save.',
  });

const columns = {
  id: wishlistItem.id,
  name: wishlistItem.name,
  priceMinor: wishlistItem.priceMinor,
  link: wishlistItem.link,
  createdAt: wishlistItem.createdAt,
};

function toItem(row: {
  id: string;
  name: string;
  priceMinor: number | null;
  link: string | null;
  createdAt: Date;
}): WishlistItem {
  return { ...row, createdAt: row.createdAt.toISOString() };
}

/** Mine, newest first. */
export async function listWishlist(me: string): Promise<WishlistItem[]> {
  const rows = await db
    .select(columns)
    .from(wishlistItem)
    .where(eq(wishlistItem.userId, me))
    .orderBy(desc(wishlistItem.createdAt), desc(wishlistItem.id));
  return rows.map(toItem);
}

/** Adds one; refused once the list holds MAX_WISHLIST_ITEMS. */
export async function addWish(me: string, input: z.output<typeof WishInput>) {
  const [held] = await db
    .select({ n: count() })
    .from(wishlistItem)
    .where(eq(wishlistItem.userId, me));
  if ((held?.n ?? 0) >= MAX_WISHLIST_ITEMS)
    throw apiError(
      'conflict',
      `Your wishlist holds up to ${MAX_WISHLIST_ITEMS} things. Remove one to add another.`,
    );
  const row = one(
    await db
      .insert(wishlistItem)
      .values({ id: newId('wish'), userId: me, ...input })
      .returning(columns),
  );
  return toItem(row);
}

/** Changes one of mine; anyone else's is not found. */
export async function editWish(me: string, id: string, changes: z.output<typeof WishChanges>) {
  const [row] = await db
    .update(wishlistItem)
    .set({
      ...(changes.name !== undefined && { name: changes.name }),
      ...(changes.priceMinor !== undefined && { priceMinor: changes.priceMinor }),
      ...(changes.link !== undefined && { link: changes.link }),
    })
    .where(and(eq(wishlistItem.id, id), eq(wishlistItem.userId, me)))
    .returning(columns);
  if (!row) throw apiError('not_found', WISH_GONE);
  return toItem(row);
}

/** Removes one of mine; anyone else's is not found. */
export async function removeWish(me: string, id: string) {
  const rows = await db
    .delete(wishlistItem)
    .where(and(eq(wishlistItem.id, id), eq(wishlistItem.userId, me)))
    .returning({ id: wishlistItem.id });
  if (rows.length === 0) throw apiError('not_found', WISH_GONE);
}
