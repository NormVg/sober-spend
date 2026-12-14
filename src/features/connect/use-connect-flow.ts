import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';

import { useConnect } from '@/api';
import { goBack } from '@/lib/navigation';
import { parseConnectPayload } from '@/lib/qr-payload';

/** Turns a scanned/typed code into a friendship or group membership, then opens it. */
export function useConnectFlow() {
  const connect = useConnect();

  const run = (raw: string, onInvalid: (message: string) => void) => {
    const code = parseConnectPayload(raw);
    if (!code) {
      onInvalid('That isn’t a Sober Spend code. Codes look like U-7KQ2MX or G-FLAT4B.');
      return;
    }
    connect.mutate(code, {
      onSuccess: (result) => {
        if (process.env.EXPO_OS === 'ios')
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
        goBack();
        router.push(
          result.kind === 'friend' ? `/person/${result.user.id}` : `/group/${result.group.id}`,
        );
      },
      onError: (e) => onInvalid(e.message),
    });
  };

  return { run, isPending: connect.isPending };
}
