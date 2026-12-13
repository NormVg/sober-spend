import { StyleSheet, Text as RNText, TextInput, View } from 'react-native';

import { Colors, Fonts, Spacing } from '@/constants/theme';
import { useCurrency } from '@/features/settings/currency';

/** The big right-aligned amount field, matching the ledger numerals. */
export function AmountInput({
  value,
  onChangeText,
  autoFocus,
}: {
  value: string;
  onChangeText: (v: string) => void;
  autoFocus?: boolean;
}) {
  const currency = useCurrency();
  // Shrink as the number grows so "2978.72" fits on one line instead of being cut off.
  const size = value.length <= 4 ? 88 : value.length <= 6 ? 72 : value.length <= 8 ? 58 : 48;
  return (
    <View style={styles.row}>
      <RNText style={styles.symbol}>{currency.symbol}</RNText>
      <TextInput
        value={value}
        onChangeText={(t) => onChangeText(t.replace(/[^0-9.]/g, ''))}
        placeholder="0"
        placeholderTextColor={Colors.faint}
        keyboardType="decimal-pad"
        keyboardAppearance="dark"
        selectionColor={Colors.rule}
        autoFocus={autoFocus}
        maxLength={10}
        accessibilityLabel={`Amount in ${currency.label}`}
        style={[styles.input, { fontSize: size, lineHeight: size * 1.14 }]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'flex-end',
    paddingHorizontal: Spacing.four,
  },
  symbol: {
    fontFamily: Fonts.bold,
    fontSize: 36,
    color: Colors.muted,
    marginRight: 6,
    marginBottom: 16,
  },
  input: {
    flexShrink: 1,
    minWidth: 56,
    fontFamily: Fonts.heavy,
    fontSize: 88,
    lineHeight: 100,
    letterSpacing: -2,
    color: Colors.blush,
    textAlign: 'right',
    fontVariant: ['tabular-nums'],
    padding: 0,
  },
});
