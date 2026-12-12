import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated from 'react-native-reanimated';

import { Colors, Spacing, type ColorName } from '@/constants/theme';

import { PressableScale, rowEntering } from './motion';
import { Numeral } from './numeral';
import { Text } from './text';

type Props = {
  minor: number;
  title: string;
  /** Quiet second line under the title: where, with whom. A string, or a node like CategoryMark. */
  meta?: ReactNode;
  /** What the amount means for you, under the amount: "you lent ₹600", "owes you". */
  note?: { text: string; color: ColorName };
  numeralColor?: ColorName;
  /** A tile or avatar on the left. */
  leading?: ReactNode;
  onPress?: () => void;
  /** Position in the list, to stagger the entrance. */
  index?: number;
};

/** One line of the ledger: words left, the amount and what it means for you right, a hairline beneath. */
export function LedgerRow({
  minor,
  title,
  meta,
  note,
  numeralColor,
  leading,
  onPress,
  index = 0,
}: Props) {
  const body = (
    <View style={styles.row}>
      {leading}
      <View style={styles.words}>
        <Text variant="bodyStrong" numberOfLines={1}>
          {title}
        </Text>
        {typeof meta === 'string' ? (
          <Text variant="meta" numberOfLines={1}>
            {meta}
          </Text>
        ) : (
          meta
        )}
      </View>
      <View style={styles.amount}>
        <Numeral minor={minor} size="row" color={numeralColor} />
        {note ? (
          <Text variant="meta" color={note.color} numberOfLines={1} style={styles.note}>
            {note.text}
          </Text>
        ) : null}
      </View>
    </View>
  );

  return (
    <Animated.View entering={rowEntering(index)}>
      {onPress ? (
        <PressableScale
          scaleTo={0.97}
          onPress={onPress}
          accessibilityRole="button"
          accessibilityLabel={title}>
          {body}
        </PressableScale>
      ) : (
        body
      )}
      <View style={styles.hairline} />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    paddingHorizontal: Spacing.four,
    paddingVertical: 16,
  },
  words: { flex: 1, gap: 3 },
  amount: { alignItems: 'flex-end', maxWidth: '48%' },
  note: { fontSize: 12.5, lineHeight: 16 },
  hairline: {
    height: StyleSheet.hairlineWidth * 2,
    marginHorizontal: Spacing.four,
    backgroundColor: Colors.hairline,
  },
});
