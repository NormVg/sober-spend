import { StyleSheet, TextInput, View } from 'react-native';

import { Colors, Fonts, Radius, Spacing } from '@/constants/theme';

import { Icon } from './icon';
import { PressableScale } from './motion';

/**
 * Filters the list under it as you type. A clear button appears once there's text.
 * The list shows its own "no matches" line, naming what was searched for.
 */
export function SearchField({
  value,
  onChangeText,
  placeholder,
  inset = true,
  raised = false,
}: {
  value: string;
  onChangeText: (v: string) => void;
  placeholder: string;
  /** Pad to the screen's edges (lists); off inside a form that already pads. */
  inset?: boolean;
  /** On a surface (inside a card): one step lighter so it still reads as a field. */
  raised?: boolean;
}) {
  return (
    <View style={[styles.wrap, inset && styles.inset, raised && styles.raised]}>
      <Icon name="search" size={18} color={Colors.muted} />
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={Colors.faint}
        selectionColor={Colors.rule}
        keyboardAppearance="dark"
        autoCorrect={false}
        autoCapitalize="none"
        returnKeyType="search"
        clearButtonMode="never"
        accessibilityLabel={placeholder}
        style={styles.input}
      />
      {value ? (
        <PressableScale
          scaleTo={0.9}
          onPress={() => onChangeText('')}
          hitSlop={12}
          accessibilityRole="button"
          accessibilityLabel="Clear search"
          style={styles.clear}>
          <Icon name="close" size={14} color={Colors.ink} />
        </PressableScale>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    backgroundColor: Colors.surface,
    borderRadius: Radius.md,
    borderCurve: 'continuous',
    paddingHorizontal: Spacing.three,
    minHeight: 46,
  },
  inset: { marginHorizontal: Spacing.four, marginBottom: Spacing.two },
  raised: { backgroundColor: Colors.surfaceHigh, margin: Spacing.two, marginBottom: 0 },
  input: {
    flex: 1,
    color: Colors.text,
    fontFamily: Fonts.medium,
    fontSize: 16,
    paddingVertical: 12,
  },
  clear: {
    width: 22,
    height: 22,
    borderRadius: Radius.pill,
    backgroundColor: Colors.muted,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
