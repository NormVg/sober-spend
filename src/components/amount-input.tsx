import { useState } from 'react';
import { StyleSheet, Text as RNText, TextInput, View } from 'react-native';

import { Colors, Fonts, Spacing } from '@/constants/theme';
import { evaluateAmount, isSum } from '@/domain/amount';
import { useCurrency } from '@/features/settings/currency';
import { formatMoney } from '@/lib/money';

import { Text } from './text';

/** The resting size, and the floor below which the text will not shrink. */
const MAX_SIZE = 88;
const MIN_SIZE = 20;

/**
 * The big right-aligned amount field, matching the ledger numerals. It takes a sum as well as
 * a number: type "25*2+10+43" on the keyboard, and it works itself out when you leave.
 *
 * The text always fits: the input takes the width it is given and the font size is computed
 * from that width for what has been typed, so no amount or sum is cut off at the edge.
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
  const [width, setWidth] = useState(0);
  // The wide end of the type, sized against the space the glyphs actually need.
  const perChar = width / value.length;
  const size = width
    ? Math.max(MIN_SIZE, Math.min(MAX_SIZE, Math.floor(perChar / 0.72)))
    : MAX_SIZE;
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
          onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
          placeholder="0"
          placeholderTextColor={Colors.faint}
          keyboardType="numbers-and-punctuation"
          keyboardAppearance="dark"
          selectionColor={Colors.rule}
          autoFocus={autoFocus}
          maxLength={24}
          accessibilityLabel={`Amount in ${currency.label}`}
          style={[styles.input, { fontSize: size, lineHeight: Math.round(size * 1.3) }]}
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
    flex: 1,
    fontFamily: Fonts.heavy,
    fontSize: MAX_SIZE,
    letterSpacing: -2,
    color: Colors.blush,
    textAlign: 'right',
    fontVariant: ['tabular-nums'],
    padding: 0,
  },
  total: { textAlign: 'right', paddingHorizontal: Spacing.four, marginTop: Spacing.one },
});
