import { StyleSheet } from 'react-native';

import { Colors, Fonts, Radius } from '@/constants/theme';
import { tint } from '@/features/ledger/categories';

import { Icon, type IconName } from './icon';
import { PressableScale } from './motion';
import { Text } from './text';

/**
 * A choice. Selected chips fill: blush by default, or their own tag color when they
 * stand for a kind of expense, so the color you pick is the color the row will carry.
 */
export function Chip({
  label,
  selected,
  onPress,
  icon,
  iconAfter = false,
  tag,
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
  icon?: IconName;
  /** Put the icon after the label, e.g. a dropdown chevron. */
  iconAfter?: boolean;
  /** A tag color (category). */
  tag?: string;
}) {
  const fill = tag ?? Colors.blush;
  const fg = selected ? Colors.onBlush : tag ? tag : Colors.text;
  return (
    <PressableScale
      scaleTo={0.97}
      onPress={onPress}
      accessibilityRole="checkbox"
      accessibilityLabel={label}
      accessibilityState={{ checked: selected }}
      style={[
        styles.chip,
        { backgroundColor: selected ? fill : tag ? tint(tag, 0.12) : Colors.surface },
      ]}>
      {icon && !iconAfter && <Icon name={icon} size={16} color={fg} filled={selected} />}
      <Text style={[styles.label, { color: fg }]}>{label}</Text>
      {icon && iconAfter && <Icon name={icon} size={16} color={fg} />}
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  chip: {
    minHeight: 40,
    paddingHorizontal: 14,
    borderRadius: Radius.pill,
    borderCurve: 'continuous',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  label: { fontFamily: Fonts.semibold, fontSize: 15, letterSpacing: -0.1 },
});
