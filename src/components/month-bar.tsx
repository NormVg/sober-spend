import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { Colors, Spacing } from '@/constants/theme';
import { monthBar, type BudgetStatus, type CategorySpend } from '@/domain/insights';
import { budgetAmounts, budgetLabel, budgetWords } from '@/features/budget/words';
import { CATEGORY_META } from '@/features/ledger/categories';
import { useCurrency } from '@/features/settings/currency';

import { CategoryMark } from './category-mark';
import { Icon } from './icon';
import { Curves, PressableScale } from './motion';
import { PulseOnce } from './micro';
import { Text } from './text';

const BAR = 6;

/**
 * The month in one bar. With a budget, the track is the budget and the fill is your spending
 * split by kind in their tag colors, so one rule says how much of the budget is used and where
 * it went; a tick marks where spending would be today if it ran evenly. Over budget, the bar
 * is full and a coral tick marks where the budget ran out. Without a budget, the kinds fill
 * the track. Below: one line on what it means, and the top three kinds.
 *
 * Nothing spent: no bar, just the quiet "Set a monthly budget" link when there's no budget.
 */
export function MonthBar({
  rows,
  status,
  month,
  monthEnd,
  onPress,
  onSetBudget,
}: {
  /** This month's spending by kind, largest first (`spendingByCategory`). */
  rows: CategorySpend[];
  /** The budget's state, or null without a budget. */
  status: BudgetStatus | null;
  /** "December". */
  month: string;
  /** The month's last day, short: "31 Dec". */
  monthEnd: string;
  /** Opens the breakdown. */
  onPress?: () => void;
  onSetBudget: () => void;
}) {
  const currency = useCurrency();
  const bar = monthBar(rows, status?.budgetMinor ?? null);

  const progress = useSharedValue(0);
  useEffect(() => {
    progress.set(withTiming(bar.filled, Curves.move));
  }, [bar.filled, progress]);
  const fill = useAnimatedStyle(() => ({ width: `${progress.value * 100}%` }));

  const setBudget = status ? null : <SetBudgetRow onPress={onSetBudget} />;
  if (bar.segments.length === 0) return setBudget;

  const top = rows.slice(0, 3);
  const words = status ? budgetWords(status, currency.code, monthEnd) : null;
  const kinds = top.map((r) => `${CATEGORY_META[r.category].label} ${r.percent}%`).join(', ');
  const label = status
    ? `${budgetLabel(status, currency.code, monthEnd)}. ${kinds}`
    : `${month}: ${kinds}`;
  const over = status?.state === 'over';

  const body = (
    <View style={styles.body}>
      <View style={styles.top}>
        <Text variant="label">{month}</Text>
        <View style={styles.aside}>
          {status ? (
            <Text variant="label" color={over ? 'owe' : 'muted'}>
              {budgetAmounts(status, currency.code)}
            </Text>
          ) : null}
          {onPress ? <Icon name="forward" size={14} color={Colors.faint} /> : null}
        </View>
      </View>

      <View style={styles.track}>
        <Animated.View style={[styles.fill, fill]}>
          {bar.segments.map((s) => (
            <View
              key={s.category}
              style={{ flex: s.fraction, backgroundColor: CATEGORY_META[s.category].color }}
            />
          ))}
        </Animated.View>
        {status && !over ? (
          <View style={[styles.tick, { left: `${status.expectedFraction * 100}%` }]} />
        ) : null}
        {bar.budgetAt !== null ? (
          // Noticed, not shouted: the mark where the budget ran out breathes once, then rests.
          <View style={[styles.tickAt, { left: `${bar.budgetAt * 100}%` }]}>
            <PulseOnce>
              <View style={[styles.tick, styles.overTick, styles.inPlace]} />
            </PulseOnce>
          </View>
        ) : null}
      </View>

      {words ? (
        <Text variant="meta" color={words.color}>
          {words.line}
        </Text>
      ) : null}
      <View style={styles.legend}>
        {top.map((r) => (
          <View key={r.category} style={styles.legendItem}>
            <CategoryMark category={r.category}>
              {`${CATEGORY_META[r.category].label} ${r.percent}%`}
            </CategoryMark>
          </View>
        ))}
      </View>
    </View>
  );

  return (
    <View>
      {onPress ? (
        <PressableScale
          scaleTo={0.98}
          onPress={onPress}
          accessibilityRole="button"
          accessibilityLabel={label}
          accessibilityHint="Opens your spending by kind">
          {body}
        </PressableScale>
      ) : (
        <View accessible accessibilityLabel={label}>
          {body}
        </View>
      )}
      {setBudget}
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
  track: {
    height: BAR,
    borderRadius: BAR / 2,
    borderCurve: 'continuous',
    backgroundColor: Colors.surfaceHigh,
    justifyContent: 'center',
  },
  // The fill clips its segments, so they grow together from the left as it draws in.
  fill: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    flexDirection: 'row',
    gap: 2,
    overflow: 'hidden',
    borderRadius: BAR / 2,
    borderCurve: 'continuous',
  },
  // "Where you'd be today": a hairline mark standing a little proud of the rule.
  tick: {
    position: 'absolute',
    width: 2,
    height: BAR + 8,
    marginLeft: -1,
    backgroundColor: Colors.text,
  },
  // Where the budget ran out, once spending went past it.
  tickAt: { position: 'absolute' },
  inPlace: { position: 'relative' },
  overTick: { backgroundColor: Colors.owe, width: 3, marginLeft: -1.5 },
  legend: { flexDirection: 'row', gap: Spacing.three },
  legendItem: { flexShrink: 1 },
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
