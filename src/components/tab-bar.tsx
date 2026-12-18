import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import type { TabListProps, TabTriggerSlotProps } from 'expo-router/ui';
import { createContext, use, useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, {
  interpolateColor,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Colors, Fonts, Radius, RuleWeight, Spacing } from '@/constants/theme';
import { useDesktop } from '@/lib/use-desktop';

import { Icon, type IconName } from './icon';
import { Curves, PressableScale, riseIn } from './motion';

const TAB_ROW_HEIGHT = 58;
const ROW_PADDING = Spacing.two;
/** How far the lit segment is inset from each tab's edges. */
const INDICATOR_INSET = Spacing.three;
const FAB_SIZE = 64;

/** Total height of the tab bar, including the bottom safe area. */
export function useTabBarHeight() {
  const insets = useSafeAreaInsets();
  // Desktop web has no bottom bar: the sidebar navigates.
  if (useDesktop()) return Spacing.four;
  return RuleWeight + TAB_ROW_HEIGHT + Math.max(insets.bottom, Spacing.two);
}

/** Bottom padding a tab screen's list needs so its last row can scroll clear of the scan button. */
export const FAB_CLEARANCE = FAB_SIZE + Spacing.five;

type MoveIndicator = (x: number, width: number) => void;
const IndicatorContext = createContext<MoveIndicator>(() => {});

/**
 * The tab bar is another ledger line: a rule across the top with one lit segment that
 * springs to whichever tab is active, and words instead of icons.
 * Drawn entirely by us, so it's identical on iOS and Android.
 */
export function TabBar({ children, style, ...rest }: TabListProps) {
  const insets = useSafeAreaInsets();
  const x = useSharedValue(0);
  const width = useSharedValue(0);
  const placed = useRef(false);

  const moveTo: MoveIndicator = (nextX, nextWidth) => {
    if (!placed.current) {
      // First placement: appear in position, don't fly in from the left edge.
      placed.current = true;
      x.set(nextX);
      width.set(withTiming(nextWidth, Curves.reveal));
      return;
    }
    x.set(withTiming(nextX, Curves.move));
    width.set(withTiming(nextWidth, Curves.move));
  };

  const indicator = useAnimatedStyle(() => ({
    width: width.value,
    transform: [{ translateX: x.value }],
  }));

  return (
    <View
      {...rest}
      // TabList hands us a row layout; the bar stacks its rule above the tabs, so ours wins.
      style={[style, styles.bar, { paddingBottom: Math.max(insets.bottom, Spacing.two) }]}>
      <View style={styles.track}>
        <Animated.View style={[styles.indicator, indicator]} />
      </View>
      <IndicatorContext value={moveTo}>
        <View style={styles.tabs}>{children}</View>
      </IndicatorContext>
    </View>
  );
}

export function TabButton({
  label,
  icon,
  isFocused = false,
  onPress,
  // The trigger passes a ref for a plain View; this Pressable doesn't need it.
  ref: _ref,
  ...rest
}: TabTriggerSlotProps & { label: string; icon: IconName }) {
  const moveIndicator = use(IndicatorContext);
  const [layout, setLayout] = useState<{ x: number; width: number } | null>(null);
  const focus = useSharedValue(isFocused ? 1 : 0);

  useEffect(() => {
    focus.set(withTiming(isFocused ? 1 : 0, Curves.state));
    if (isFocused && layout) {
      // onLayout measures from the row's own edge, padding already inside: add only the inset.
      moveIndicator(layout.x + INDICATOR_INSET, layout.width - INDICATOR_INSET * 2);
    }
  }, [isFocused, layout, moveIndicator, focus]);

  const labelStyle = useAnimatedStyle(() => ({
    color: interpolateColor(focus.value, [0, 1], [Colors.muted, Colors.blush]),
  }));

  return (
    <Pressable
      {...rest}
      onLayout={(e) => setLayout({ x: e.nativeEvent.layout.x, width: e.nativeEvent.layout.width })}
      onPress={(e) => {
        if (!isFocused) Haptics.selectionAsync().catch(() => {});
        onPress?.(e);
      }}
      accessibilityRole="tab"
      accessibilityLabel={label}
      accessibilityState={{ selected: isFocused }}
      style={styles.tab}>
      <Icon
        name={icon}
        size={22}
        color={isFocused ? Colors.blush : Colors.muted}
        filled={isFocused}
      />
      <Animated.Text style={[styles.label, labelStyle]}>{label}</Animated.Text>
    </Pressable>
  );
}

/**
 * The main action floats above the tab bar, over the content: scan a QR to pay and record it
 * (or to add a friend). Adding by hand sits in the top bars. A ring in the page color cuts it
 * out from whatever scrolls beneath — separation without a shadow. (Named AddButton for the
 * tabs layout that mounts it.)
 */
export function AddButton() {
  const tabBarHeight = useTabBarHeight();
  return (
    <Animated.View
      entering={riseIn(150)}
      style={[styles.fabWrap, { bottom: tabBarHeight + Spacing.three }]}
      pointerEvents="box-none">
      <PressableScale
        scaleTo={0.94}
        onPress={() => {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
          router.push('/scan');
        }}
        accessibilityRole="button"
        accessibilityLabel="Scan to pay or split"
        style={styles.fab}>
        <Icon name="scan" size={28} color={Colors.onBlush} />
      </PressableScale>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: 'column', alignItems: 'stretch', backgroundColor: Colors.ink },
  track: { height: RuleWeight, backgroundColor: Colors.ruleTrack },
  indicator: { height: RuleWeight, backgroundColor: Colors.blush, borderRadius: RuleWeight },
  tabs: { flexDirection: 'row', paddingHorizontal: ROW_PADDING },
  tab: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 3, height: TAB_ROW_HEIGHT },
  label: { fontFamily: Fonts.semibold, fontSize: 12, letterSpacing: 0.1 },
  fabWrap: { position: 'absolute', right: Spacing.four },
  fab: {
    width: FAB_SIZE,
    height: FAB_SIZE,
    borderRadius: Radius.pill,
    backgroundColor: Colors.blush,
    borderWidth: 5,
    borderColor: Colors.ink,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
