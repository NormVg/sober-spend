import * as WebBrowser from 'expo-web-browser';

import { Colors } from '@/constants/theme';
import { API_URL } from '@/lib/config';

/** The website pages the app links to: one copy of the legal text, on the web. */
export const PAGES = {
  terms: `${API_URL}/terms`,
  privacy: `${API_URL}/privacy`,
  deleteAccount: `${API_URL}/delete-account`,
  dmca: `${API_URL}/dmca`,
  home: API_URL,
} as const;

/** Opens one of our pages in an in-app browser, in the app's colors. */
export function openPage(page: keyof typeof PAGES) {
  return WebBrowser.openBrowserAsync(PAGES[page], {
    toolbarColor: Colors.ink,
    controlsColor: Colors.blush,
    presentationStyle: WebBrowser.WebBrowserPresentationStyle.PAGE_SHEET,
  });
}
