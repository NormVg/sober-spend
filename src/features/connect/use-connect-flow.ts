import { router } from 'expo-router';

import { parseConnectPayload } from '@/lib/qr-payload';

/**
 * A scanned or typed code opens the confirm step (`/connect/[code]`), which shows who or what
 * it leads to before anything connects. Replaces the current sheet, so closing goes home.
 */
export function useConnectFlow() {
  const run = (raw: string, onInvalid: (message: string) => void) => {
    const code = parseConnectPayload(raw);
    if (!code) {
      onInvalid('That isn’t a Sober Spend code. Codes look like U-7KQ2MX or G-FLAT4B.');
      return;
    }
    router.replace({ pathname: '/connect/[code]', params: { code } });
  };

  return { run };
}
