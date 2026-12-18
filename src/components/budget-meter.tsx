import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { Colors, Spacing } from '@/constants/theme';
import type { BudgetStatus } from '@/domain/insights';
import { budgetLabel, budgetWords } from '@/features/budget/words';
import { useCurrency } from '@/features/settings/currency';

import { Icon } from './icon';
import { Curves, PressableScale } from './motion';
import { Text } from './text';

/** The fill by state: quiet while on pace, brighter when running ahead, coral once over. */
const FILL = { under: Colors.muted, edge: Colors.text, over: Colors.owe } as const;

const BAR = 4;

/**
 * The month against its budget: a slim rule that fills to what's spent, a tick where spending
 * would be today if it ran evenly, and one plain line on what's left. Quieter than the hero
 * above it on purpose: the hero stays the loud thing.
 */
export function BudgetMeter({
  status,
  month,
  onPress,
}: {
  status: BudgetStatus;
  /** The month's name, for "by the end of December". */
  month: string;
  onPress?: () => void;
}) {
  const currency = useCurrency();
  const words = budgetWords(status, currency.code, month);
  const target = Math.min(1, Math.max(0, status.fraction));
  const progress = useSharedValue(0);
  useEffect(() => {
    progress.set(withTiming(target, Curves.move));
  }, [target, progress]);
  const lit = useAnimatedStyle(() => ({ width: `${progress.value * 100}%` }));
  const percent = Math.round(status.fraction * 100);

  const body = (
    <View style={styles.body}>
      <View style={styles.top}>
        <Text variant="label">Monthly budget</Text>
        <View style={styles.aside}>
          <Text variant="label" color={status.state === 'over' ? 'owe' : 'faint'}>
            {percent}% used
          </Text>
          {onPress ? <Icon name="forward" size={14} color={Colors.faint} /> : null}
        </View>
      </View>
      <View style={styles.track}>
        <Animated.View style={[styles.fill, { backgroundColor: FILL[status.state] }, lit]} />
        {status.state !== 'over' && (
          <View style={[styles.tick, { left: `${status.expectedFraction * 100}%` }]} />
        )}
      </View>
      <View style={styles.words}>
        <Text variant="meta" color={words.color}>
          {words.line}
        </Text>
        {words.pace ? (
          <Text variant="meta" color="faint">
            {words.pace}
          </Text>
        ) : null}
      </View>
    </View>
  );

  const label = budgetLabel(status, currency.code, month);
  return onPress ? (
    <PressableScale
      scaleTo={0.98}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint="Opens where your money went this month">
      {body}
    </PressableScale>
  ) : (
    <View accessible accessibilityLabel={label}>
      {body}
    </View>
  );
}

/** No budget yet: one quiet line that leads to where it's set, not a card asking for it. */
export function SetBudgetRow({ onPress }: { onPress: () => void }) {
  return (
    <PressableScale
      scaleTo={0.98}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel="Set a monthly budget"
      style={styles.setRow}>
      <Icon name="wallet" size={18} color={Colors.muted} />
      <Text variant="meta" style={styles.setWords}>
        Set a monthly budget
      </Text>
      <Icon name="forward" size={14} color={Colors.faint} />
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  body: {
    paddingHorizontal: Spacing.four,
    paddingTop: Spacing.three + Spacing.one,
    paddingBottom: Spacing.two,
    gap: Spacing.two + Spacing.one,
  },
  top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  aside: { flexDirection: 'row', alignItems: 'center', gap: Spacing.one },
  track: { height: BAR, backgroundColor: Colors.surfaceHigh, justifyContent: 'center' },
  fill: { position: 'absolute', left: 0, top: 0, bottom: 0 },
  // "Where you'd be today": a hairline mark standing a little proud of the rule.
  tick: {
    position: 'absolute',
    width: 2,
    height: BAR + 8,
    marginLeft: -1,
    backgroundColor: Colors.text,
  },
  words: { gap: Spacing.half },
  setRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    minHeight: 44,
    paddingHorizontal: Spacing.four,
    paddingTop: Spacing.two,
  },
  setWords: { flex: 1 },
});
