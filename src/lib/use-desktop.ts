import { Platform, useWindowDimensions } from 'react-native';

/** Below this width the web app is the phone app in a column; at or above it, a desktop layout. */
export const DESKTOP_MIN_WIDTH = 960;

/** True on the web in a window wide enough for the sidebar layout. Always false on phones. */
export function useDesktop() {
  const { width } = useWindowDimensions();
  return Platform.OS === 'web' && width >= DESKTOP_MIN_WIDTH;
}
