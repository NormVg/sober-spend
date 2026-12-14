import { StyleSheet, TextInput, View } from 'react-native';

import { Colors, Fonts, Radius, Spacing } from '@/constants/theme';

import { Icon } from './icon';
import { PressableScale } from './motion';
import { Text } from './text';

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
  bare = false,
  autoFocus = false,
  onCancel,
}: {
  value: string;
  onChangeText: (v: string) => void;
  placeholder: string;
  /** Pad to the screen's edges (lists); off inside a form that already pads. */
  inset?: boolean;
  /** On a surface (inside a card): one step lighter so it still reads as a field. */
  raised?: boolean;
  /** The first row of a card: no fill, no margins, a hairline under it. */
  bare?: boolean;
  autoFocus?: boolean;
  /** Shows "Cancel" beside the field: it clears the search and closes it. */
  onCancel?: () => void;
}) {
  const field = (
    <View
      style={[
        styles.wrap,
        !onCancel && inset && !bare && styles.inset,
        raised && styles.raised,
        bare && styles.bare,
        onCancel && styles.grow,
      ]}>
      <Icon name="search" size={18} color={Colors.muted} />
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={Colors.faint}
        selectionColor={Colors.rule}
        keyboardAppearance="dark"
        autoFocus={autoFocus}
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
  if (!onCancel) return field;
  return (
    <View style={[styles.bar, inset && styles.inset]}>
      {field}
      <PressableScale
        scaleTo={0.96}
        onPress={() => {
          onChangeText('');
          onCancel();
        }}
        hitSlop={8}
        accessibilityRole="button"
        accessibilityLabel="Cancel search"
        style={styles.cancel}>
        <Text style={styles.cancelText}>Cancel</Text>
      </PressableScale>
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
  bar: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three },
  grow: { flex: 1 },
  cancel: { minHeight: 44, justifyContent: 'center' },
  cancelText: { fontFamily: Fonts.semibold, fontSize: 16, color: Colors.blush },
  raised: { backgroundColor: Colors.surfaceHigh, margin: Spacing.two, marginBottom: 0 },
  bare: {
    backgroundColor: 'transparent',
    borderRadius: 0,
    paddingHorizontal: Spacing.three,
    minHeight: 48,
    borderBottomWidth: StyleSheet.hairlineWidth * 2,
    borderBottomColor: Colors.hairline,
  },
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
