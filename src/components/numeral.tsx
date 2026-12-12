import { Text as RNText, StyleSheet } from 'react-native';

import { Colors, Fonts, type ColorName } from '@/constants/theme';
import { useCurrency } from '@/features/settings/currency';
import { formatDigits } from '@/lib/money';

import { useCountUp } from './motion';

/** hero: one per screen. large: a receipt total. medium: detail headers. row: list amounts. small: inline. */
const SIZES = { hero: 84, large: 56, medium: 40, row: 26, small: 20 } as const;

type Props = {
  minor: number;
  size?: keyof typeof SIZES;
  color?: ColorName;
  /** Prefix the currency symbol, set small. */
  symbol?: boolean;
  /** Count up to the value when it appears or changes. */
  animate?: boolean;
};

/**
 * A bold amount. Decimals and the currency symbol are set small so the whole number reads
 * first: ₹ 8,065.67 → "8,065" dominates, "₹" and ".67" whisper.
 */
export function Numeral({ minor, size = 'row', color = 'text', symbol = false, animate }: Props) {
  const currency = useCurrency();
  const counted = useCountUp(minor);
  const shown = animate ? counted : minor;
  const fontSize = SIZES[size];
  const [whole, fraction] = formatDigits(shown, currency.code).split('.');
  const small = {
    fontSize: Math.round(fontSize * (size === 'hero' ? 0.4 : 0.6)),
    letterSpacing: 0,
  };

  return (
    <RNText
      numberOfLines={1}
      adjustsFontSizeToFit
      minimumFontScale={0.45}
      accessibilityLabel={`${currency.symbol}${formatDigits(minor, currency.code)}`}
      style={[
        styles.numeral,
        {
          fontSize,
          lineHeight: Math.round(fontSize * 1.08),
          letterSpacing: -fontSize * (size === 'hero' || size === 'large' ? 0.045 : 0.025),
          color: Colors[color],
        },
      ]}>
      {symbol && <RNText style={[small, styles.symbol]}>{currency.symbol} </RNText>}
      {whole}
      {fraction && <RNText style={[small, styles.fraction]}>.{fraction}</RNText>}
    </RNText>
  );
}

const styles = StyleSheet.create({
  numeral: {
    fontFamily: Fonts.bold,
    fontVariant: ['tabular-nums'],
    textAlign: 'right',
    flexShrink: 1,
    includeFontPadding: false,
  },
  symbol: { fontFamily: Fonts.semibold, opacity: 0.5 },
  fraction: { opacity: 0.7 },
});
