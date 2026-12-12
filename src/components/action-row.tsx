import { StyleSheet, View } from 'react-native';

import { Colors, Spacing } from '@/constants/theme';

import { Icon, type IconName } from './icon';
import { PressableScale } from './motion';
import { Text } from './text';

/** A quiet row at the end of a list offering the next thing to do, e.g. "Start a group". */
export function ActionRow({
  icon,
  title,
  meta,
  onPress,
}: {
  icon: IconName;
  title: string;
  meta?: string;
  onPress: () => void;
}) {
  return (
    <PressableScale onPress={onPress} accessibilityRole="button" accessibilityLabel={title}>
      <View style={styles.row}>
        <View style={styles.tile}>
          <Icon name={icon} size={20} color={Colors.muted} />
        </View>
        <View style={styles.words}>
          <Text variant="bodyStrong" color="muted">
            {title}
          </Text>
          {meta ? (
            <Text variant="meta" color="faint">
              {meta}
            </Text>
          ) : null}
        </View>
        <Icon name="forward" size={16} color={Colors.faint} />
      </View>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    paddingHorizontal: Spacing.four,
    paddingVertical: 14,
  },
  tile: {
    width: 42,
    height: 42,
    borderRadius: 21,
    borderCurve: 'continuous',
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: Colors.faint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  words: { flex: 1, gap: 3 },
});
