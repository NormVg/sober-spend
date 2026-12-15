import { Platform } from 'react-native';

import type { UpiAppId } from '@/domain/upi';
import { createPersistedValue, usePersistedValue } from '@/lib/kv-store';

/**
 * Which app a scanned payment opens in, remembered once picked.
 *
 * Android's `upi://` brings up the system's own chooser, so that is the default there. iOS
 * gives `upi://` to one app that claimed it (WhatsApp, on many phones), so the default there
 * is Google Pay and the picker is how the rest get used.
 */
export const upiAppSetting = createPersistedValue<UpiAppId>(
  'settings:upi-app:v1',
  Platform.OS === 'ios' ? 'gpay' : 'any',
);

export const useUpiApp = () => usePersistedValue(upiAppSetting);
