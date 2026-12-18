import { router, usePathname, type Href } from 'expo-router';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { Colors, Fonts, Radius, RuleWeight, Spacing } from '@/constants/theme';

import { Button } from './button';
import { Icon, type IconName } from './icon';
import { Curves } from './motion';
import { Text } from './text';
import { Logo } from './logo';
import { Wordmark } from './top-bar';

const SIDEBAR = 264;
const COLUMN = 760;

type Section = 'home' | 'people' | 'groups' | 'you';
const NAV: { key: Section; label: string; icon: IconName; href: Href }[] = [
  { key: 'home', label: 'Home', icon: 'home', href: '/' },
  { key: 'people', label: 'People', icon: 'person', href: '/people' },
  { key: 'groups', label: 'Groups', icon: 'group', href: '/groups' },
  { key: 'you', label: 'You', icon: 'qr', href: '/you' },
];

/** Which sidebar entry a path belongs to: a person's page lives under People, and so on. */
function sectionOf(path: string): Section {
  if (path === '/people' || path.startsWith('/person/')) return 'people';
  if (path === '/groups' || path.startsWith('/group/')) return 'groups';
  if (path === '/you') return 'you';
  return 'home';
}

/**
 * The desktop web layout for a page: a sidebar (the wordmark, the sections on a ledger rule
 * whose lit segment slides to the active one, then the actions), and the page in a column.
 */
export function DesktopShell({ children }: { children: ReactNode }) {
  return (
    <View style={styles.shell}>
      <Sidebar />
      <View style={styles.main}>
        <View style={styles.column}>{children}</View>
      </View>
    </View>
  );
}

function Sidebar() {
  const active = sectionOf(usePathname());
  const spots = useRef<Partial<Record<Section, { y: number; height: number }>>>({});
  const [measured, setMeasured] = useState(0);
  const y = useSharedValue(0);
  const height = useSharedValue(0);
  const placed = useRef(false);

  useEffect(() => {
    const spot = spots.current[active];
    if (!spot) return;
    if (!placed.current) {
      placed.current = true;
      y.set(spot.y);
      height.set(withTiming(spot.height, Curves.reveal));
      return;
    }
    y.set(withTiming(spot.y, Curves.move));
    height.set(withTiming(spot.height, Curves.move));
  }, [active, measured, y, height]);

  const lit = useAnimatedStyle(() => ({
    height: height.value,
    transform: [{ translateY: y.value }],
  }));

  return (
    <View style={styles.sidebar}>
      <View style={styles.brand}>
        <Logo size={36} />
        <Wordmark size={28} tracking={-1.1} color={Colors.blush} />
      </View>

      <View style={styles.nav} accessibilityRole="tablist">
        <View style={styles.track}>
          <Animated.View style={[styles.lit, lit]} />
        </View>
        {NAV.map((item) => (
          <NavItem
            key={item.key}
            label={item.label}
            icon={item.icon}
            href={item.href}
            active={item.key === active}
            onMeasure={(spot) => {
              spots.current[item.key] = spot;
              setMeasured((n) => n + 1);
            }}
          />
        ))}
      </View>

      <View style={styles.actions}>
        <Button label="Add expense" icon="plus" onPress={() => router.push('/expense/new')} />
        <QuietLink icon="scan" label="Scan a code" onPress={() => router.push('/scan')} />
        <QuietLink icon="qr" label="My code" onPress={() => router.push('/you')} />
      </View>
    </View>
  );
}

function NavItem({
  label,
  icon,
  href,
  active,
  onMeasure,
}: {
  label: string;
  icon: IconName;
  href: Href;
  active: boolean;
  onMeasure: (spot: { y: number; height: number }) => void;
}) {
  const [hover, setHover] = useState(false);
  return (
    <Pressable
      onLayout={(e) =>
        onMeasure({ y: e.nativeEvent.layout.y, height: e.nativeEvent.layout.height })
      }
      onPress={() => router.navigate(href)}
      onHoverIn={() => setHover(true)}
      onHoverOut={() => setHover(false)}
      accessibilityRole="tab"
      accessibilityLabel={label}
      accessibilityState={{ selected: active }}
      style={({ pressed }) => [
        styles.item,
        (hover || pressed) && !active && styles.itemHover,
        pressed && { transform: [{ scale: 0.98 }] },
      ]}>
      <Icon name={icon} size={22} color={active ? Colors.blush : Colors.muted} filled={active} />
      <Text style={[styles.itemLabel, { color: active ? Colors.blush : Colors.text }]}>
        {label}
      </Text>
    </Pressable>
  );
}

function QuietLink({
  icon,
  label,
  onPress,
}: {
  icon: IconName;
  label: string;
  onPress: () => void;
}) {
  const [hover, setHover] = useState(false);
  return (
    <Pressable
      onPress={onPress}
      onHoverIn={() => setHover(true)}
      onHoverOut={() => setHover(false)}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => [styles.quiet, (hover || pressed) && styles.itemHover]}>
      <Icon name={icon} size={20} color={Colors.muted} />
      <Text style={styles.quietLabel}>{label}</Text>
    </Pressable>
  );
}

/**
 * A sheet on the desktop: a card in the middle of the window over the dimmed page.
 * Clicking outside it or pressing Escape closes it, like its close button.
 */
export function SheetDialog({ children }: { children: ReactNode }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && router.canGoBack()) router.back();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
  return (
    <View style={styles.dim}>
      <Pressable
        style={StyleSheet.absoluteFill}
        onPress={() => router.canGoBack() && router.back()}
        accessibilityRole="button"
        accessibilityLabel="Close"
      />
      <View style={styles.dialog}>{children}</View>
    </View>
  );
}

/** Sign-in on the desktop: the phone screen, centred. */
export function NarrowColumn({ children }: { children: ReactNode }) {
  return <View style={styles.narrow}>{children}</View>;
}

const styles = StyleSheet.create({
  shell: { flex: 1, flexDirection: 'row', backgroundColor: Colors.ink },
  sidebar: {
    width: SIDEBAR,
    paddingHorizontal: Spacing.four,
    paddingTop: Spacing.five,
    paddingBottom: Spacing.four,
    gap: Spacing.five,
  },
  brand: {
    paddingHorizontal: Spacing.three,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  nav: { gap: Spacing.one, position: 'relative' },
  track: {
    position: 'absolute',
    right: -Spacing.four,
    top: 0,
    bottom: 0,
    width: RuleWeight,
    backgroundColor: Colors.ruleTrack,
    borderRadius: RuleWeight,
  },
  lit: { width: RuleWeight, backgroundColor: Colors.blush, borderRadius: RuleWeight },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    height: 48,
    paddingHorizontal: Spacing.three,
    borderRadius: Radius.md,
    borderCurve: 'continuous',
  },
  itemHover: { backgroundColor: Colors.surface },
  itemLabel: { fontFamily: Fonts.semibold, fontSize: 17 },
  actions: { gap: Spacing.two },
  quiet: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    height: 44,
    paddingHorizontal: Spacing.three,
    borderRadius: Radius.md,
    borderCurve: 'continuous',
  },
  quietLabel: { fontFamily: Fonts.semibold, fontSize: 15, color: Colors.muted },
  main: { flex: 1, borderLeftWidth: StyleSheet.hairlineWidth, borderLeftColor: Colors.hairline },
  column: { flex: 1, width: '100%', maxWidth: COLUMN, alignSelf: 'center' },
  dim: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(11, 9, 9, 0.78)',
    padding: Spacing.five,
  },
  dialog: {
    width: '100%',
    maxWidth: 560,
    height: '100%',
    maxHeight: 820,
    borderRadius: Radius.lg,
    borderCurve: 'continuous',
    overflow: 'hidden',
    backgroundColor: Colors.ink,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: Colors.faint,
  },
  narrow: { flex: 1, width: '100%', maxWidth: 460, alignSelf: 'center' },
});
