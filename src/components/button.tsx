import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

import { feel } from '@/lib/feel';
import { Colors, Fonts, Radius, Spacing } from '@/constants/theme';

import { Icon, type IconName } from './icon';
import { PressableScale } from './motion';
import { Text } from './text';

type Props = {
  label: string;
  onPress: () => void;
  /** primary: the one action on a screen. secondary: a quieter alternative. ghost: text only. */
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger' | 'dangerGhost';
  icon?: IconName;
  disabled?: boolean;
  loading?: boolean;
  /** Said beside the spinner while loading, e.g. "Opening Google…". */
  loadingLabel?: string;
  style?: StyleProp<ViewStyle>;
};

/** A press that starts something; a firm one for the red, final actions. */
export function tapFeedback(variant?: string) {
  if (variant === 'danger') feel.final();
  else feel.tap();
}

const FG = {
  primary: Colors.onBlush,
  secondary: Colors.text,
  ghost: Colors.muted,
  danger: Colors.danger,
  dangerGhost: Colors.danger,
} as const;

export function Button({
  label,
  onPress,
  variant = 'primary',
  icon,
  disabled,
  loading,
  loadingLabel,
  style,
}: Props) {
  const fg = disabled ? Colors.faint : FG[variant];
  const inactive = disabled || loading;
  // Text-only buttons stay text when disabled: just the faint label, no well.
  const textOnly = variant === 'ghost' || variant === 'dangerGhost';
  return (
    <PressableScale
      scaleTo={0.97}
      onPress={() => {
        tapFeedback(variant);
        onPress();
      }}
      disabled={inactive}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: inactive, busy: loading }}
      style={[styles.base, styles[variant], disabled && !textOnly && styles.disabled, style]}>
      {loading ? (
        <>
          <ActivityIndicator color={fg} />
          {loadingLabel && <Text style={[styles.label, { color: fg }]}>{loadingLabel}</Text>}
        </>
      ) : (
        <>
          {icon && <Icon name={icon} size={20} color={fg} />}
          <Text style={[styles.label, { color: fg }]}>{label}</Text>
        </>
      )}
    </PressableScale>
  );
}

/** An icon in a round, quiet well, with a 44pt hit area. */
export function IconButton({
  icon,
  label,
  onPress,
}: {
  icon: IconName;
  label: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={4}
      style={styles.iconHit}>
      {({ pressed }) => (
        <View style={[styles.well, pressed && styles.wellPressed]}>
          <Icon name={icon} size={20} color={Colors.text} />
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    minHeight: 56,
    borderRadius: Radius.pill,
    borderCurve: 'continuous',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.two,
    paddingHorizontal: Spacing.four,
  },
  primary: { backgroundColor: Colors.blush },
  secondary: { backgroundColor: Colors.surfaceHigh },
  ghost: { minHeight: 44 },
  danger: { backgroundColor: 'rgba(255, 77, 90, 0.12)' },
  dangerGhost: { minHeight: 44 },
  // Disabled reads as "not yet": a quiet well, not a faded version of the real thing.
  disabled: { backgroundColor: Colors.surface },
  label: { fontFamily: Fonts.bold, fontSize: 16, letterSpacing: -0.2 },
  iconHit: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  well: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  wellPressed: { backgroundColor: Colors.surfaceHigh, transform: [{ scale: 0.92 }] },
});
