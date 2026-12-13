import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { Text as RNText, StyleSheet, View } from 'react-native';

import { Colors, Spacing } from '@/constants/theme';

import { Logo } from './logo';
import { IconButton } from './button';
import { Text } from './text';

/**
 * The sober.spend wordmark: the dot is the one raspberry thing in it.
 *
 * The font sets the period after the r's arm, about 0.2em from the stem and touching the s.
 * Optically that pushes the dot onto the s, so it moves left by DOT_SHIFT (less than the baseline gap asks: the arm over it already reads as close), taken from the
 * r's spacing and given back after the dot: the s stays where it was.
 */
const DOT_SHIFT = 0.06;

export function Wordmark({
  size = 20,
  tracking = -0.6,
  color = Colors.text,
}: {
  size?: number;
  tracking?: number;
  color?: string;
}) {
  const shift = size * DOT_SHIFT;
  const base = { fontSize: size, lineHeight: Math.round(size * 1.2), letterSpacing: tracking };
  return (
    <Text
      variant="wordmark"
      style={[base, { color }]}
      accessibilityRole="header"
      accessibilityLabel="Sober Spend">
      sobe
      {/* plain RN Text: it inherits the wordmark's font, where ours would reset it to body */}
      <RNText style={{ letterSpacing: tracking - shift }}>r</RNText>
      <RNText style={{ color: Colors.rule, letterSpacing: tracking + shift }}>.</RNText>
      spend
    </Text>
  );
}

/**
 * In-screen top bar. Pass `title` for a big screen title, `wordmark` for the home screen,
 * or `back` for a pushed screen.
 */
export function TopBar({
  title,
  wordmark,
  back,
  right,
}: {
  title?: string;
  wordmark?: boolean;
  back?: boolean;
  right?: ReactNode;
}) {
  return (
    <View style={styles.bar}>
      {back ? (
        <View style={styles.back}>
          <IconButton icon="back" label="Back" onPress={() => router.back()} />
        </View>
      ) : wordmark ? (
        <View style={styles.brand}>
          <Logo size={30} />
          <Wordmark />
        </View>
      ) : (
        <Text variant="title" accessibilityRole="header">
          {title}
        </Text>
      )}
      <View style={styles.right}>{right}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.four,
    paddingTop: Spacing.two,
    paddingBottom: Spacing.two,
    minHeight: 60,
  },
  back: { marginLeft: -Spacing.three + 4 },
  brand: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  right: { flexDirection: 'row', marginRight: -10 },
});
