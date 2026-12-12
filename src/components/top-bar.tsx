import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { Colors, Spacing } from '@/constants/theme';

import { IconButton } from './button';
import { Text } from './text';

/** The sober.spend wordmark: the dot is the one raspberry thing in it. */
export function Wordmark() {
  return (
    <Text variant="wordmark" accessibilityRole="header" accessibilityLabel="Sober Spend">
      sober
      <Text variant="wordmark" style={{ color: Colors.rule }}>
        .
      </Text>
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
        <Wordmark />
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
  right: { flexDirection: 'row', marginRight: -10 },
});
