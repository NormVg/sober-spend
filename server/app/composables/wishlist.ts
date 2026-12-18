import type { WishlistItem } from '#domain/wishlist';

type NewWish = { name: string; priceMinor: number | null; link: string | null };

/** The wishlist's calls (server/api/wishlist*): only ever the signed-in person's own. */
export const wishApi = {
  list: () => call<WishlistItem[]>('GET', '/api/wishlist'),
  add: (input: NewWish) => call<WishlistItem>('POST', '/api/wishlist', input),
  edit: (id: string, changes: Partial<NewWish>) =>
    call<WishlistItem>('PATCH', `/api/wishlist/${encodeURIComponent(id)}`, changes),
  remove: (id: string) => call<void>('DELETE', `/api/wishlist/${encodeURIComponent(id)}`),
};

/**
 * My wishlist, loaded on first use and shared by the page and its sheets. Private, so it is
 * kept apart from the ledger. Changes go through `mutate`, which reloads it after the server
 * agrees.
 */
export function useWishlist() {
  const data = useState<WishlistItem[] | null>('wishlist', () => null);
  const error = useState<ApiError | null>('wishlist-error', () => null);
  const pending = useState('wishlist-pending', () => false);

  async function refresh() {
    pending.value = true;
    try {
      data.value = await wishApi.list();
      error.value = null;
    } catch (e) {
      error.value =
        e instanceof ApiError ? e : new ApiError('Something went wrong. Try again.', 'server');
    } finally {
      pending.value = false;
    }
  }
  if (import.meta.client && !data.value && !pending.value && !error.value) void refresh();

  async function mutate<T>(run: () => Promise<T>) {
    const result = await run();
    await refresh();
    return result;
  }

  return { data, error, pending, refresh, mutate };
}
