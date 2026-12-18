import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';

/**
 * Haptics by meaning, not by strength. Each moment in the app picks the feeling it should have;
 * this file decides what that feels like in the hand. No-ops on the web.
 *
 *   tap      a press that starts something (primary buttons)
 *   select   choosing among options (chips, tabs, segmented, a picked day)
 *   done     something was saved or confirmed (expense added, friend connected, copied)
 *   relief   a balance reached zero (settled up)
 *   notQuite input that can't be used yet (gentle; never punishing)
 *   final    something was removed for good (delete, leave, remove friend)
 */
const run = (fn: () => Promise<void>) => {
  if (Platform.OS === 'web') return;
  fn().catch(() => {
    // Haptics are a nicety: a device without them (or with them off) is not an error.
  });
};

export const feel = {
  tap: () => run(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)),
  select: () => run(() => Haptics.selectionAsync()),
  done: () => run(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)),
  relief: () =>
    run(async () => {
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      await new Promise((r) => setTimeout(r, 140));
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Soft);
    }),
  notQuite: () => run(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning)),
  final: () => run(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Rigid)),
};
