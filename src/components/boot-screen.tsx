import { StyleSheet, View } from 'react-native';

import { Colors, Spacing } from '@/constants/theme';

import { LogoLoader } from './logo-loader';
import { Wordmark } from './top-bar';

/**
 * What the web shows while it checks the session and loads fonts (phones keep the native
 * splash up instead): the logo loader, the wordmark, and the raspberry rule under it. One
 * thing moves (the coin), so the rule stays still.
 */
export function BootScreen() {
  return (
    <View style={styles.screen}>
      <LogoLoader size={96} label="Loading Sober Spend" />
      <Wordmark size={34} tracking={-1.4} color={Colors.blush} />
      <View style={styles.rule} />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.three,
    backgroundColor: Colors.ink,
  },
  rule: { width: 56, height: 3, borderRadius: 2, backgroundColor: Colors.rule },
});
