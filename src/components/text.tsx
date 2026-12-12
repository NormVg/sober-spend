import { StyleSheet, Text as RNText, type TextProps as RNTextProps } from 'react-native';

import { Colors, Fonts, type ColorName } from '@/constants/theme';

export type TextProps = RNTextProps & {
  variant?: 'body' | 'bodyStrong' | 'title' | 'heading' | 'meta' | 'label' | 'wordmark';
  color?: ColorName;
};

export function Text({ variant = 'body', color, style, ...rest }: TextProps) {
  return (
    <RNText
      style={[styles.base, styles[variant], color && { color: Colors[color] }, style]}
      {...rest}
    />
  );
}

const styles = StyleSheet.create({
  base: { color: Colors.text, fontFamily: Fonts.regular },
  body: { fontSize: 16, lineHeight: 22 },
  bodyStrong: { fontFamily: Fonts.semibold, fontSize: 16, lineHeight: 21, letterSpacing: -0.2 },
  title: { fontFamily: Fonts.heavy, fontSize: 34, lineHeight: 40, letterSpacing: -1.1 },
  heading: { fontFamily: Fonts.bold, fontSize: 22, lineHeight: 28, letterSpacing: -0.4 },
  meta: { fontSize: 13, lineHeight: 18, color: Colors.muted },
  label: {
    fontFamily: Fonts.semibold,
    fontSize: 11,
    lineHeight: 14,
    letterSpacing: 1.6,
    textTransform: 'uppercase',
    color: Colors.muted,
  },
  wordmark: { fontFamily: Fonts.heavy, fontSize: 20, lineHeight: 26, letterSpacing: -0.6 },
});
