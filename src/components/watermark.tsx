import { useState } from 'react';
import { StyleSheet, Text as RNText, View } from 'react-native';

import { Colors, Fonts, Spacing } from '@/constants/theme';

const DOT_SHIFT = 0.06;
/** The wordmark is about this many ems wide at the heavy weight. */
const WIDTH_EMS = 6.1;

/**
 * The wordmark as a page watermark: full width, quiet, and decorative. It sits
 * at the end of the content, so a short page still ends on the brand instead of
 * empty space. The dot keeps the same optical shift as the real wordmark.
 */
export function Watermark() {
  const [width, setWidth] = useState(0);
  const size = width > 0 ? width / WIDTH_EMS : 48;
  const tracking = -size * 0.045;
  const shift = size * DOT_SHIFT;
  return (
    <View
      onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
      style={styles.wrap}
      accessible={false}
      importantForAccessibility="no-hide-descendants">
      <RNText
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={0.8}
        allowFontScaling={false}
        style={[
          styles.word,
          { fontSize: size, lineHeight: Math.round(size * 1.08), letterSpacing: tracking },
        ]}>
        sobe
        <RNText style={{ letterSpacing: tracking - shift }}>r</RNText>
        <RNText style={{ color: Colors.rule, letterSpacing: tracking + shift }}>.</RNText>
        spend
      </RNText>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    marginTop: 'auto',
    paddingHorizontal: Spacing.four,
    paddingTop: Spacing.five,
    paddingBottom: Spacing.four,
    opacity: 0.9,
  },
  word: {
    fontFamily: Fonts.heavy,
    color: Colors.surfaceHigh,
    textAlign: 'center',
  },
});
