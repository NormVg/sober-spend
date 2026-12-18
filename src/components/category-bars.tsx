import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';

import { Colors, Spacing } from '@/constants/theme';
import type { CategorySpend } from '@/domain/insights';
import { CATEGORY_META } from '@/features/ledger/categories';
import { useCurrency } from '@/features/settings/currency';
import { formatMoney } from '@/lib/money';

import { CategoryMark } from './category-mark';
import { Icon } from './icon';
import { Curves, PressableScale, riseIn, rowEntering } from './motion';
import { Numeral } from './numeral';
import { Text } from './text';

const BAR = 4;

/**
 * Home's "Where it went": one stacked rule split by kind in their tag colors, and the top
 * three beneath it as marks with their share. Tapping opens the full breakdown.
 */
export function CategoryStrip({ rows, onPress }: { rows: CategorySpend[]; onPress: () => void }) {
  const currency = useCurrency();
  const top = rows.slice(0, 3);
  const label = `Where it went: ${top
    .map(
      (r) =>
        `${CATEGORY_META[r.category].label} ${formatMoney(r.minor, currency.code)}, ${r.percent}%`,
    )
    .join('; ')}`;
  return (
    <Animated.View entering={riseIn(80)}>
      <PressableScale
        scaleTo={0.98}
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityHint="Opens the breakdown by kind"
        style={styles.strip}>
        <View style={styles.top}>
          <Text variant="label">Where it went</Text>
          <Icon name="forward" size={14} color={Colors.faint} />
        </View>
        <View style={styles.stack}>
          {rows.map((r) => (
            <View
              key={r.category}
              style={{ flex: r.minor, backgroundColor: CATEGORY_META[r.category].color }}
            />
          ))}
        </View>
        <View style={styles.legend}>
          {top.map((r) => (
            <View key={r.category} style={styles.legendItem}>
              <CategoryMark category={r.category}>
                {`${CATEGORY_META[r.category].label} ${r.percent}%`}
              </CategoryMark>
            </View>
          ))}
        </View>
      </PressableScale>
    </Animated.View>
  );
}

/**
 * One kind in the breakdown, built like a ledger row: mark and name left with how many
 * expenses and its share, the amount right, and a thin rule in its color for its part.
 */
export function CategoryRow({ row, index = 0 }: { row: CategorySpend; index?: number }) {
  const currency = useCurrency();
  const meta = CATEGORY_META[row.category];
  const progress = useSharedValue(0);
  useEffect(() => {
    progress.set(withDelay(Math.min(index, 8) * 35, withTiming(row.percent / 100, Curves.move)));
  }, [row.percent, index, progress]);
  const lit = useAnimatedStyle(() => ({ width: `${progress.value * 100}%` }));

  return (
    <Animated.View
      entering={rowEntering(index)}
      accessible
      accessibilityLabel={`${meta.label}: ${formatMoney(row.minor, currency.code)}, ${row.percent}% of the month, ${row.count} ${row.count === 1 ? 'expense' : 'expenses'}`}>
      <View style={styles.row}>
        <Icon name={meta.icon} size={22} color={meta.color} />
        <View style={styles.words}>
          <Text variant="bodyStrong" numberOfLines={1}>
            {meta.label}
          </Text>
          <Text variant="meta" numberOfLines={1}>
            {row.count} {row.count === 1 ? 'expense' : 'expenses'} · {row.percent}%
          </Text>
        </View>
        <Numeral minor={row.minor} size="row" />
      </View>
      <View style={styles.barTrack}>
        <Animated.View style={[styles.barFill, { backgroundColor: meta.color }, lit]} />
      </View>
      <View style={styles.hairline} />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  strip: {
    paddingHorizontal: Spacing.four,
    paddingTop: Spacing.three,
    paddingBottom: Spacing.two,
    gap: Spacing.two + Spacing.one,
  },
  top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  stack: { flexDirection: 'row', height: BAR, gap: 2 },
  legend: { flexDirection: 'row', gap: Spacing.three },
  legendItem: { flexShrink: 1 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    paddingHorizontal: Spacing.four,
    paddingTop: 16,
    paddingBottom: 12,
  },
  words: { flex: 1, gap: 3 },
  barTrack: {
    height: 2,
    marginHorizontal: Spacing.four,
    marginBottom: 16,
    backgroundColor: Colors.surfaceHigh,
  },
  barFill: { height: 2 },
  hairline: {
    height: StyleSheet.hairlineWidth * 2,
    marginHorizontal: Spacing.four,
    backgroundColor: Colors.hairline,
  },
});
