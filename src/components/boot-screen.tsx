import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';

import { Colors, Spacing } from '@/constants/theme';

import { Logo } from './logo';
import { Wordmark } from './top-bar';

/**
 * What the web shows while it checks the session and loads fonts (phones keep the native
 * splash up instead): the wordmark, and the raspberry rule under it breathing.
 */
export function BootScreen() {
  const pulse = useSharedValue(0.35);
  useEffect(() => {
    pulse.set(
      withRepeat(
        withSequence(withTiming(1, { duration: 700 }), withTiming(0.35, { duration: 700 })),
        -1,
      ),
    );
  }, [pulse]);
  const breathe = useAnimatedStyle(() => ({ opacity: pulse.value }));

  return (
    <View
      style={styles.screen}
      accessibilityLabel="Loading Sober Spend"
      accessibilityRole="progressbar">
      <Logo size={96} />
      <Wordmark size={34} tracking={-1.4} color={Colors.blush} />
      <Animated.View style={[styles.rule, breathe]} />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.three,
    backgroundColor: Colors.ink,
  },
  rule: { width: 56, height: 3, borderRadius: 2, backgroundColor: Colors.rule },
});
