import { StyleSheet, View } from 'react-native';

import { feel } from '@/lib/feel';
import { Colors, Fonts, Radius } from '@/constants/theme';
import { tint } from '@/features/ledger/categories';

import { Icon, type IconName } from './icon';
import { PressableScale } from './motion';
import { Text } from './text';

/**
 * A choice. Selected chips fill: blush by default, or their own tag color when they
 * stand for a kind of expense, so the color you pick is the color the row will carry.
 *
 * Chips in a row are one choice among several (`radio`, the default). A chip that does
 * something instead ("Whole amount") is a `button`. Pass `expanded` for a chip that opens a
 * list under it: it wears a chevron that turns over while the list is open.
 */
export function Chip({
  label,
  selected,
  onPress,
  icon,
  iconAfter = false,
  tag,
  role = 'radio',
  expanded,
  accessibilityLabel,
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
  icon?: IconName;
  /** Put the icon after the label. */
  iconAfter?: boolean;
  /** A tag color (category). */
  tag?: string;
  role?: 'radio' | 'button';
  /** Opens a list in place; the chevron shows which way. */
  expanded?: boolean;
  accessibilityLabel?: string;
}) {
  const fill = tag ?? Colors.blush;
  const fg = selected ? Colors.onBlush : tag ? tag : Colors.text;
  const opens = expanded !== undefined;
  return (
    <PressableScale
      scaleTo={0.97}
      onPress={() => {
        feel.select();
        onPress();
      }}
      accessibilityRole={opens ? 'button' : role}
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={
        opens ? { expanded, selected } : role === 'radio' ? { selected } : undefined
      }
      style={[
        styles.chip,
        opens && styles.opens,
        { backgroundColor: selected ? fill : tag ? tint(tag, 0.12) : Colors.surface },
      ]}>
      {icon && !iconAfter && <Icon name={icon} size={16} color={fg} filled={selected} />}
      <Text style={[styles.label, { color: fg }]} numberOfLines={1}>
        {label}
      </Text>
      {icon && iconAfter && <Icon name={icon} size={16} color={fg} />}
      {opens ? (
        <View style={expanded ? styles.flipped : undefined}>
          <Icon name="down" size={16} color={fg} />
        </View>
      ) : null}
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  chip: {
    flexShrink: 1,
    minHeight: 40,
    paddingHorizontal: 14,
    borderRadius: Radius.pill,
    borderCurve: 'continuous',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  opens: { paddingRight: 12 },
  flipped: { transform: [{ rotate: '180deg' }] },
  label: { flexShrink: 1, fontFamily: Fonts.semibold, fontSize: 15, letterSpacing: -0.1 },
});
