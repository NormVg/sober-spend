import { StyleSheet, Text as RNText, TextInput, View } from 'react-native';

import { Colors, Fonts, Spacing } from '@/constants/theme';
import { evaluateAmount, isSum } from '@/domain/amount';
import { useCurrency } from '@/features/settings/currency';
import { formatMoney } from '@/lib/money';

import { Text } from './text';

/**
 * The big right-aligned amount field, matching the ledger numerals. It takes a sum as well as
 * a number: type "25*2+10+43" on the keyboard, and it works itself out when you leave.
 */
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
  // Shrink as the text grows so a number, or a sum, fits on one line instead of being cut off.
  const size =
    value.length <= 4
      ? 88
      : value.length <= 6
        ? 72
        : value.length <= 8
          ? 58
          : value.length <= 10
            ? 42
            : value.length <= 12
              ? 34
              : value.length <= 16
                ? 28
                : 22;
  const total = isSum(value) ? evaluateAmount(value) : null;
  return (
    <View>
      <View style={styles.row}>
        <RNText style={styles.symbol}>{currency.symbol}</RNText>
        <TextInput
          value={value}
          onChangeText={(t) => onChangeText(t.replace(/[^0-9.+\-*/()]/g, ''))}
          onBlur={() => {
            // A sum becomes its total, so the field holds the amount you'll actually save.
            if (!isSum(value)) return;
            const minor = evaluateAmount(value);
            if (minor !== null) onChangeText(String(minor / 100));
          }}
          placeholder="0"
          placeholderTextColor={Colors.faint}
          keyboardType="numbers-and-punctuation"
          keyboardAppearance="dark"
          selectionColor={Colors.rule}
          autoFocus={autoFocus}
          maxLength={24}
          accessibilityLabel={`Amount in ${currency.label}`}
          style={[styles.input, { fontSize: size, lineHeight: size * 1.14 }]}
        />
      </View>
      {total !== null && (
        <Text variant="meta" style={styles.total}>
          = {formatMoney(total, currency.code)}
        </Text>
      )}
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
  total: { textAlign: 'right', paddingHorizontal: Spacing.four, marginTop: Spacing.one },
});
