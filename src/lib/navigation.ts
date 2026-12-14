import { router, type Href } from 'expo-router';

/**
 * Goes back when there is history. A screen opened directly (a deep link, a
 * notification, a reload) has none, so it opens the fallback instead of
 * logging "GO_BACK was not handled".
 */
export function goBack(fallback: Href = '/') {
  if (router.canGoBack()) router.back();
  else router.replace(fallback);
}
