import type { ReactNode } from 'react';
import { StyleSheet, TextInput, View, type TextInputProps } from 'react-native';

import { Colors, Fonts, Radius, Spacing } from '@/constants/theme';

import { Text } from './text';

/**
 * A labelled text input. `trailing` sits inside the field on the right, for one small action
 * that fills it (e.g. reading a UPI ID from a QR photo).
 */
export function Field({
  label,
  trailing,
  ...input
}: TextInputProps & { label: string; trailing?: ReactNode }) {
  return (
    <View style={styles.wrap}>
      <Text variant="label">{label}</Text>
      <View style={styles.box}>
        <TextInput
          placeholderTextColor={Colors.faint}
          selectionColor={Colors.rule}
          keyboardAppearance="dark"
          accessibilityLabel={label}
          style={[styles.input, trailing ? styles.inputWithTrailing : null]}
          {...input}
        />
        {trailing ? <View style={styles.trailing}>{trailing}</View> : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: Spacing.two },
  box: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderRadius: Radius.md,
    borderCurve: 'continuous',
  },
  input: {
    flex: 1,
    color: Colors.text,
    fontFamily: Fonts.medium,
    fontSize: 17,
    paddingHorizontal: Spacing.three,
    paddingVertical: 14,
  },
  inputWithTrailing: { paddingRight: Spacing.one },
  trailing: { paddingRight: Spacing.two },
});
