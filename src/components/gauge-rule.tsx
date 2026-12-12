import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';

import { Colors, RuleWeight } from '@/constants/theme';

import { Curves } from './motion';

/**
 * The ledger rule. With `fill` it becomes a gauge: the lit part shows a fraction (0–1) —
 * e.g. how much of an expense is yours. It fills in when it appears and glides to new values.
 * Without `fill` the whole rule is lit.
 */
export function GaugeRule({
  fill,
  color = Colors.rule,
  from = 'end',
  delay = 0,
}: {
  fill?: number;
  color?: string;
  /** Which side the lit part grows from. Numerals are right-aligned, so `end` by default. */
  from?: 'start' | 'end';
  /** Milliseconds to wait before the first fill, for staggering a list. */
  delay?: number;
}) {
  const target = fill === undefined ? 1 : Math.min(1, Math.max(0, fill));
  const progress = useSharedValue(0);

  useEffect(() => {
    progress.set(withDelay(delay, withTiming(target, Curves.reveal)));
  }, [target, delay, progress]);

  const lit = useAnimatedStyle(() => ({ width: `${progress.value * 100}%` }));

  return (
    <View style={[styles.track, from === 'start' && styles.fromStart]} accessible={false}>
      <Animated.View style={[styles.fill, { backgroundColor: color }, lit]} />
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    height: RuleWeight,
    backgroundColor: Colors.ruleTrack,
    flexDirection: 'row',
    justifyContent: 'flex-end',
  },
  fromStart: { justifyContent: 'flex-start' },
  fill: { height: RuleWeight },
});
