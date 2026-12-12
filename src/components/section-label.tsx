import { StyleSheet, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';

import { Spacing } from '@/constants/theme';

import { Text } from './text';
import { nativeOnly } from './motion';

/** Small tracked label introducing a block of rows, with an optional right-hand aside. */
export function SectionLabel({ children, aside }: { children: string; aside?: string }) {
  return (
    <Animated.View entering={nativeOnly(FadeIn.duration(300))} style={styles.wrap}>
      <Text variant="label">{children}</Text>
      {aside ? (
        <Text variant="label" color="faint">
          {aside}
        </Text>
      ) : (
        <View />
      )}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.four,
    paddingTop: Spacing.four + Spacing.two,
    paddingBottom: Spacing.one,
  },
});
