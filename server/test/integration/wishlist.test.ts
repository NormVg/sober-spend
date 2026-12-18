import { eq } from 'drizzle-orm';
import type { EventHandler } from 'h3';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

import { MAX_WISHLIST_ITEMS } from '#domain/wishlist';

import { db, sql } from '../../server/db/client';
import { wishlistItem } from '../../server/db/schema';
import { newId } from '../../server/lib/codes';
import { loadLedger } from '../../server/lib/ledger';
import { addWish, editWish, listWishlist, removeWish, WishInput } from '../../server/lib/wishlist';
import { seeder } from '../seed';

// DELETE /api/me runs as written, signed in as whoever `signedIn.id` names.
const signedIn = vi.hoisted(() => {
  // Nitro auto-imports these in the real server.
  Object.assign(globalThis, {
    defineEventHandler: (handler: unknown) => handler,
    setResponseStatus: () => undefined,
  });
  return { id: '' };
});
vi.mock('../../server/lib/session', () => ({ requireUserId: async () => signedIn.id }));

const seed = seeder();
let asha: string;
let bina: string;

beforeAll(async () => {
  asha = await seed.person('Asha Rao');
  bina = await seed.person('Bina Shah');
  await seed.friends(asha, bina);
});

afterAll(async () => {
  await seed.cleanup();
  await sql.end();
});

const add = (
  me: string,
  input: { name: string; priceMinor?: number | null; link?: string | null },
) => addWish(me, WishInput.parse(input));

const refusal = (code: string, message: string) => ({ data: { code, message } });

describe('a wishlist', () => {
  it('adds, lists newest first, changes and removes', async () => {
    const pods = await add(asha, {
      name: '  AirPods  ',
      priceMinor: 2_490_000,
      link: 'https://www.apple.com/in/airpods/',
    });
    expect(pods).toMatchObject({
      name: 'AirPods',
      priceMinor: 2_490_000,
      link: 'https://www.apple.com/in/airpods/',
    });
    expect(pods.id).toMatch(/^wish_/);
    const lamp = await add(asha, { name: 'Desk lamp' });
    expect(lamp).toMatchObject({ priceMinor: null, link: null });

    expect((await listWishlist(asha)).map((i) => i.name)).toEqual(['Desk lamp', 'AirPods']);

    const edited = await editWish(asha, lamp.id, { priceMinor: 180_000 });
    expect(edited).toMatchObject({ name: 'Desk lamp', priceMinor: 180_000, link: null });
    const cleared = await editWish(asha, pods.id, { link: null, priceMinor: null });
    expect(cleared).toMatchObject({ name: 'AirPods', priceMinor: null, link: null });

    await removeWish(asha, lamp.id);
    expect((await listWishlist(asha)).map((i) => i.id)).toEqual([pods.id]);
    await removeWish(asha, pods.id);
  });

  it('is its owner’s alone: someone else can’t see, change or remove it', async () => {
    const item = await add(asha, { name: 'Running shoes', priceMinor: 900_000 });
    const gone = refusal('not_found', 'That’s no longer on your wishlist.');

    expect((await listWishlist(bina)).some((i) => i.id === item.id)).toBe(false);
    await expect(editWish(bina, item.id, { name: 'Mine now' })).rejects.toMatchObject(gone);
    await expect(removeWish(bina, item.id)).rejects.toMatchObject(gone);
    await expect(removeWish(bina, item.id)).rejects.toMatchObject({ statusCode: 404 });

    // Untouched, and nowhere in the ledger anyone loads, its owner's included.
    expect((await listWishlist(asha)).find((i) => i.id === item.id)?.name).toBe('Running shoes');
    expect(JSON.stringify(await loadLedger(bina))).not.toContain('Running shoes');
    expect(JSON.stringify(await loadLedger(asha))).not.toContain('Running shoes');
    await removeWish(asha, item.id);
  });

  it('says an item that is already gone is gone', async () => {
    const item = await add(asha, { name: 'Kindle' });
    await removeWish(asha, item.id);
    await expect(removeWish(asha, item.id)).rejects.toMatchObject(
      refusal('not_found', 'That’s no longer on your wishlist.'),
    );
  });

  it(`holds up to ${MAX_WISHLIST_ITEMS} things, then asks to remove one first`, async () => {
    const chirag = await seed.person('Chirag Iyer');
    await db.insert(wishlistItem).values(
      Array.from({ length: MAX_WISHLIST_ITEMS }, (_, i) => ({
        id: newId('wish'),
        userId: chirag,
        name: `Thing ${i + 1}`,
      })),
    );
    await expect(add(chirag, { name: 'One more' })).rejects.toMatchObject(
      refusal(
        'conflict',
        `Your wishlist holds up to ${MAX_WISHLIST_ITEMS} things. Remove one to add another.`,
      ),
    );
    // Someone else's full list is no limit on mine.
    const mine = await add(asha, { name: 'Headphones' });
    await removeWish(asha, mine.id);
  });

  it('goes with the account when it is deleted', async () => {
    const dev = await seed.person('Dev Menon');
    await add(dev, { name: 'Camera', priceMinor: 6_500_000 });
    signedIn.id = dev;
    const { default: deleteMe } = (await import('../../server/api/me.delete')) as {
      default: EventHandler;
    };
    await deleteMe({ headers: new Headers() } as unknown as Parameters<EventHandler>[0]);
    expect(await db.select().from(wishlistItem).where(eq(wishlistItem.userId, dev))).toEqual([]);
  });
});
