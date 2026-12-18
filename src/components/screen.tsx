import { useEffect, useState, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  cancelAnimation,
  FadeIn,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';

import { Colors, Radius, Spacing } from '@/constants/theme';

import { Button } from './button';
import { type IconName } from './icon';
import { Text } from './text';
import { Icon } from './icon';
import { LogoLoader } from './logo-loader';
import { nativeOnly, riseIn } from './motion';

/** Full-screen page that respects the notch. The custom tab bar handles the bottom inset. */
export function Screen({ children }: { children: ReactNode }) {
  return (
    <SafeAreaView edges={['top']} style={styles.screen}>
      {children}
    </SafeAreaView>
  );
}

/** How long a load shows only the logo loader before the skeleton takes over. */
const SKELETON_AFTER_MS = 600;

/**
 * Loading: for the first moment, the logo loader alone, so a quick load never flashes grey
 * bones. If it's still loading after that, the skeleton fades in: the rows that are coming,
 * breathing softly, so the page doesn't jump when they land.
 */
export function Loading({ rows = 6 }: { rows?: number }) {
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    const id = setTimeout(() => setSlow(true), SKELETON_AFTER_MS);
    return () => clearTimeout(id);
  }, []);

  if (!slow)
    return (
      <View style={styles.loader}>
        <LogoLoader size={48} />
      </View>
    );
  return (
    <Animated.View entering={nativeOnly(FadeIn.duration(200))}>
      <Skeleton rows={rows} />
    </Animated.View>
  );
}

function Skeleton({ rows }: { rows: number }) {
  const pulse = useSharedValue(0.5);
  useEffect(() => {
    pulse.set(
      withRepeat(
        withSequence(withTiming(1, { duration: 700 }), withTiming(0.5, { duration: 700 })),
        -1,
      ),
    );
    return () => cancelAnimation(pulse);
  }, [pulse]);
  const breathe = useAnimatedStyle(() => ({ opacity: pulse.value }));

  return (
    <Animated.View
      style={[styles.skeleton, breathe]}
      accessibilityLabel="Loading"
      accessibilityRole="progressbar">
      <View style={[styles.bone, { width: 120, height: 12, marginBottom: Spacing.three }]} />
      <View
        style={[styles.bone, { width: '70%', height: 64, alignSelf: 'flex-end', marginBottom: 40 }]}
      />
      {Array.from({ length: rows }, (_, i) => (
        <View key={i} style={styles.boneRow}>
          <View style={{ flex: 1, gap: 8 }}>
            <View style={[styles.bone, { width: `${55 - (i % 3) * 10}%`, height: 14 }]} />
            <View style={[styles.bone, { width: '30%', height: 10 }]} />
          </View>
          <View style={[styles.bone, { width: 64, height: 22 }]} />
        </View>
      ))}
    </Animated.View>
  );
}

type Action = { label: string; icon?: IconName; onPress: () => void };

/**
 * An empty page is an invitation: a small composed scene of tag tiles, one line saying what
 * belongs here, one saying how it gets here, and the action that does it (plus an alternative).
 */
export function EmptyState({
  art = DEFAULT_ART,
  title,
  body,
  primary,
  secondary,
}: {
  /** Three small receipts fanned out, each marked with an icon in a tag color. */
  art?: [Art, Art, Art];
  title: string;
  body: string;
  primary?: Action;
  secondary?: Action;
}) {
  return (
    <View style={styles.empty}>
      <View style={styles.art} accessible={false}>
        {art.map((a, i) => (
          <Animated.View
            key={i}
            entering={riseIn(60 + i * 40)}
            style={[styles.artTile, ART_POSITIONS[i]]}>
            <MiniReceipt icon={a.icon} color={a.color} scale={i === 1 ? 1 : 0.84} lit={i === 1} />
          </Animated.View>
        ))}
      </View>
      <Animated.View entering={riseIn(160)} style={styles.copy}>
        <Text variant="heading" style={styles.center}>
          {title}
        </Text>
        <Text variant="body" color="muted" style={[styles.center, styles.body]}>
          {body}
        </Text>
      </Animated.View>
      <Animated.View entering={riseIn(220)} style={styles.actions}>
        {primary && <Button label={primary.label} icon={primary.icon} onPress={primary.onPress} />}
        {secondary && (
          <Button
            label={secondary.label}
            icon={secondary.icon}
            variant="secondary"
            onPress={secondary.onPress}
          />
        )}
      </Animated.View>
    </View>
  );
}
type Art = { icon: IconName; color: string };

const DEFAULT_ART: [Art, Art, Art] = [
  { icon: 'food', color: '#FFB36B' },
  { icon: 'tab', color: Colors.blush },
  { icon: 'travel', color: '#7FB2FF' },
];

/** A tiny slip of paper: a mark, two lines of "text", a total — the empty-state's still life. */
function MiniReceipt({
  icon,
  color,
  scale,
  lit,
}: {
  icon: IconName;
  color: string;
  scale: number;
  lit: boolean;
}) {
  const w = 74 * scale;
  return (
    <View style={{ width: w }}>
      <View
        style={[
          styles.slip,
          {
            padding: 10 * scale,
            gap: 6 * scale,
            backgroundColor: lit ? Colors.surfaceHigh : Colors.surface,
          },
        ]}>
        <Icon name={icon} size={16 * scale} color={color} />
        <View style={[styles.slipLine, { width: '80%' }]} />
        <View style={[styles.slipLine, { width: '55%' }]} />
        <View style={[styles.slipTotal, { backgroundColor: lit ? Colors.blush : Colors.faint }]} />
      </View>
      <Svg width={w} height={5}>
        <Path
          d={Array.from({ length: 6 }, (_, i) => {
            const step = w / 6;
            return `${i === 0 ? 'M0 0 ' : ''}L${i * step + step / 2} 5 L${(i + 1) * step} 0`;
          }).join(' ')}
          fill={lit ? Colors.surfaceHigh : Colors.surface}
        />
      </Svg>
    </View>
  );
}

const ART_POSITIONS = [
  { left: 6, top: 18, transform: [{ rotate: '-9deg' }] },
  { left: 51, top: 0, zIndex: 2 },
  { left: 108, top: 18, transform: [{ rotate: '8deg' }] },
] as const;

export function ErrorState({ error, onRetry }: { error: Error; onRetry: () => void }) {
  return (
    <EmptyState
      art={[
        { icon: 'reset', color: Colors.muted },
        { icon: 'wallet', color: Colors.danger },
        { icon: 'reset', color: Colors.muted },
      ]}
      title="Couldn’t load your tab"
      body={error.message}
      primary={{ label: 'Try again', icon: 'reset', onPress: onRetry }}
    />
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.ink },
  loader: { alignItems: 'center', paddingTop: Spacing.six + Spacing.five },
  skeleton: { paddingHorizontal: Spacing.four, paddingTop: Spacing.four },
  bone: { backgroundColor: Colors.surface, borderRadius: Radius.sm, borderCurve: 'continuous' },
  boneRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    paddingVertical: 14,
  },
  empty: {
    alignItems: 'center',
    paddingHorizontal: Spacing.four,
    paddingTop: Spacing.five,
    paddingBottom: Spacing.four,
  },
  art: { width: 176, height: 112, marginBottom: Spacing.four },
  slip: { borderTopLeftRadius: 8, borderTopRightRadius: 8 },
  slipLine: { height: 4, borderRadius: 2, backgroundColor: Colors.faint, opacity: 0.6 },
  slipTotal: { height: 7, width: '40%', borderRadius: 3, alignSelf: 'flex-end', marginTop: 4 },
  artTile: { position: 'absolute' },
  copy: { gap: Spacing.two, alignItems: 'center', maxWidth: 320 },
  center: { textAlign: 'center' },
  body: { fontSize: 15, lineHeight: 21 },
  actions: { alignSelf: 'stretch', gap: Spacing.two, marginTop: Spacing.four },
});
