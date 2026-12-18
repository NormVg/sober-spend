import type { ReactNode } from 'react';
import {
  Platform,
  RefreshControl,
  StyleSheet,
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  type RefreshControlProps,
} from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  type SharedValue,
} from 'react-native-reanimated';

import { Colors } from '@/constants/theme';
import { useRefresh } from '@/lib/use-refresh';

import { LogoLoader } from './logo-loader';

/** Pull-to-reload for any list or scroll view: `refreshControl={<Refresh onRefresh={refetch} />}`. */
export function Refresh({
  onRefresh,
  ...rest
}: Omit<RefreshControlProps, 'refreshing' | 'onRefresh'> & { onRefresh: () => Promise<unknown> }) {
  const state = useRefresh(onRefresh);
  return (
    <RefreshControl
      {...rest}
      refreshing={state.refreshing}
      onRefresh={state.onRefresh}
      tintColor={Colors.blush}
      colors={[Colors.onBlush]}
      progressBackgroundColor={Colors.blush}
    />
  );
}

/**
 * Pull to reload with the logo: as you pull, the coin rises out of the chai; let go and it
 * drops in again and again until the page has reloaded. iPhone only: Android doesn't report
 * how far a list is pulled, so it keeps its own (blush) circle.
 *
 * Wrap the list in a `flex: 1` View, render `logo` before it, and spread `scroll` on the list.
 */
export function usePullLogo(onRefresh: () => Promise<unknown>): {
  logo: ReactNode;
  scroll: {
    refreshControl: React.ReactElement<RefreshControlProps>;
    onScroll: (e: NativeSyntheticEvent<NativeScrollEvent>) => void;
    scrollEventThrottle: number;
  };
} {
  const state = useRefresh(onRefresh);
  const lift = useSharedValue(0);
  const ios = Platform.OS === 'ios';
  return {
    logo: ios ? <PullLogo lift={lift} refreshing={state.refreshing} /> : null,
    scroll: {
      refreshControl: (
        <RefreshControl
          refreshing={state.refreshing}
          onRefresh={state.onRefresh}
          tintColor={ios ? 'transparent' : Colors.blush}
          colors={[Colors.onBlush]}
          progressBackgroundColor={Colors.blush}
        />
      ),
      onScroll: (e) => {
        if (ios) lift.set(Math.min(1, Math.max(0, -e.nativeEvent.contentOffset.y / 90)));
      },
      scrollEventThrottle: 16,
    },
  };
}

function PullLogo({ lift, refreshing }: { lift: SharedValue<number>; refreshing: boolean }) {
  const shown = useAnimatedStyle(() => ({
    // Nothing until a real pull: iOS reports a few points of pull at rest.
    opacity: refreshing ? 1 : Math.min(1, Math.max(0, (lift.value - 0.2) * 2.5)),
  }));
  return (
    <Animated.View pointerEvents="none" style={[styles.logo, shown]}>
      <View>
        <LogoLoader size={44} mode={refreshing ? 'loop' : 'still'} lift={lift} label="Reloading" />
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  logo: { position: 'absolute', top: 12, left: 0, right: 0, alignItems: 'center' },
});
