import { StyleSheet, TextInput, View, type TextInputProps } from 'react-native';

import { Colors, Fonts, Radius, Spacing } from '@/constants/theme';

import { Text } from './text';

export function Field({ label, ...input }: TextInputProps & { label: string }) {
  return (
    <View style={styles.wrap}>
      <Text variant="label">{label}</Text>
      <TextInput
        placeholderTextColor={Colors.faint}
        selectionColor={Colors.rule}
        keyboardAppearance="dark"
        accessibilityLabel={label}
        style={styles.input}
        {...input}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: Spacing.two },
  input: {
    backgroundColor: Colors.surface,
    color: Colors.text,
    fontFamily: Fonts.medium,
    fontSize: 17,
    paddingHorizontal: Spacing.three,
    paddingVertical: 14,
    borderRadius: Radius.md,
    borderCurve: 'continuous',
  },
});
