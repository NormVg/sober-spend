import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { Spacing, type ColorName } from '@/constants/theme';

import { GaugeRule } from './gauge-rule';
import { Numeral } from './numeral';
import { Text } from './text';

/**
 * The top of a screen and its one loud thing: a label, a very large number that counts up,
 * a caption line, and the raspberry ledger rule drawing in beneath it.
 */
export function Hero({
  label,
  minor,
  color = 'blush',
  caption,
}: {
  label: string;
  minor: number;
  color?: ColorName;
  caption?: ReactNode;
}) {
  return (
    <View>
      <View style={styles.body}>
        <Text variant="label">{label}</Text>
        <Numeral minor={minor} size="hero" color={color} symbol animate />
        {caption ? <View style={styles.caption}>{caption}</View> : null}
      </View>
      <GaugeRule from="start" />
    </View>
  );
}

const styles = StyleSheet.create({
  body: {
    paddingHorizontal: Spacing.four,
    paddingTop: Spacing.three,
    paddingBottom: Spacing.four,
    gap: Spacing.two,
  },
  caption: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
});
