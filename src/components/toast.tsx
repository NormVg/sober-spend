import { StyleSheet, View } from 'react-native';
import Animated, { Easing, FadeInUp, FadeOutUp } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { create } from 'zustand';

import { Colors, Fonts, Radius, Spacing } from '@/constants/theme';

import { DrawnCheck } from './micro';
import { Text } from './text';
import { nativeOnly } from './motion';

type Toast = { id: number; message: string };

const useToastStore = create<{ toast: Toast | null }>(() => ({ toast: null }));
let timer: ReturnType<typeof setTimeout> | undefined;

/** Confirms that something happened, in a short line at the top. Names the action's result. */
export function showToast(message: string) {
  useToastStore.setState({ toast: { id: Date.now(), message } });
  clearTimeout(timer);
  timer = setTimeout(() => useToastStore.setState({ toast: null }), 2200);
}

/** Render once, at the root. */
export function ToastHost() {
  const toast = useToastStore((s) => s.toast);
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
            <DrawnCheck size={14} playKey={toast.id} delay={140} />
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
