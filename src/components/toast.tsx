import { useSyncExternalStore } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { Easing, FadeInUp, FadeOutUp } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Colors, Fonts, Radius, Spacing } from '@/constants/theme';

import { Icon } from './icon';
import { Text } from './text';
import { nativeOnly } from './motion';

type Toast = { id: number; message: string };

let current: Toast | null = null;
let timer: ReturnType<typeof setTimeout> | undefined;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

/** Confirms that something happened, in a short line at the top. Names the action's result. */
export function showToast(message: string) {
  current = { id: Date.now(), message };
  emit();
  clearTimeout(timer);
  timer = setTimeout(() => {
    current = null;
    emit();
  }, 2200);
}

function useToast() {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => current,
    () => current,
  );
}

/** Render once, at the root. */
export function ToastHost() {
  const toast = useToast();
  const insets = useSafeAreaInsets();
  return (
    <View pointerEvents="none" style={[styles.host, { top: insets.top + Spacing.two }]}>
      {toast && (
        <Animated.View
          key={toast.id}
          entering={nativeOnly(FadeInUp.duration(240).easing(Easing.bezier(0.22, 1, 0.36, 1)))}
          exiting={FadeOutUp.duration(160).easing(Easing.in(Easing.quad))}
          style={styles.toast}
          accessibilityLiveRegion="polite"
          accessibilityRole="alert">
          <View style={styles.tick}>
            <Icon name="check" size={14} color={Colors.blush} />
          </View>
          <Text style={styles.message} numberOfLines={1}>
            {toast.message}
          </Text>
        </Animated.View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  host: { position: 'absolute', left: 0, right: 0, alignItems: 'center', zIndex: 100 },
  toast: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    backgroundColor: Colors.blush,
    borderRadius: Radius.pill,
    paddingVertical: 10,
    paddingLeft: 10,
    paddingRight: Spacing.three,
    maxWidth: '88%',
  },
  tick: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: Colors.ink,
    alignItems: 'center',
    justifyContent: 'center',
  },
  message: { fontFamily: Fonts.bold, fontSize: 15, color: Colors.onBlush },
});
