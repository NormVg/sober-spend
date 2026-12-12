import { StyleSheet, View } from 'react-native';

import type { Category } from '@/domain/types';
import { CATEGORY_META } from '@/features/ledger/categories';

import { Icon } from './icon';
import { Text } from './text';

/** The kind of an expense, inline: its icon in its tag color, then the words that follow. */
export function CategoryMark({
  category,
  children,
  size = 14,
}: {
  category: Category;
  children?: string;
  size?: number;
}) {
  const meta = CATEGORY_META[category];
  return (
    <View style={styles.row} accessibilityLabel={`${meta.label}${children ? `, ${children}` : ''}`}>
      <Icon name={meta.icon} size={size} color={meta.color} />
      {children ? (
        <Text variant="meta" numberOfLines={1} style={styles.words}>
          {children}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  words: { flexShrink: 1 },
});
