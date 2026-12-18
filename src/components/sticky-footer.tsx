import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedKeyboard, useAnimatedStyle } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Colors, Spacing } from '@/constants/theme';

/**
 * Pins a sheet's main action to the bottom of the screen, always in the same place,
 * and rides up with the keyboard so it's never hidden. Same behavior on iOS and Android.
 * One action per footer; a second one goes beside it in a `FooterPair`, never stacked.
 */
export function StickyFooter({ children }: { children: ReactNode }) {
  const insets = useSafeAreaInsets();
  const keyboard = useAnimatedKeyboard();
  const lift = useAnimatedStyle(() => ({
    paddingBottom: Math.max(keyboard.height.value, insets.bottom) + Spacing.three,
  }));
  return <Animated.View style={[styles.footer, lift]}>{children}</Animated.View>;
}

/**
 * The main action with a quieter alternative beside it ("Just record it", "Done"), on one line
 * so the footer stays one button tall. Pass the alternative as a `ghost` Button.
 */
export function FooterPair({ secondary, children }: { secondary: ReactNode; children: ReactNode }) {
  return (
    <View style={styles.pair}>
      {secondary}
      <View style={styles.main}>{children}</View>
    </View>
  );
}

/** Style for the ghost Button in a `FooterPair`: tighter sides, so the main action keeps its room. */
export const footerSecondary = { paddingHorizontal: Spacing.three } as const;

const styles = StyleSheet.create({
  footer: {
    paddingHorizontal: Spacing.four,
    paddingTop: Spacing.three,
    gap: Spacing.two,
    backgroundColor: Colors.ink,
  },
  pair: { flexDirection: 'row', alignItems: 'center', gap: Spacing.one },
  main: { flex: 1 },
});
