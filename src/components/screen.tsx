import { type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';

import { Colors, Spacing } from '@/constants/theme';

import { Button } from './button';
import { EmptyArt, type Scene } from './empty-art';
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

/**
 * Loading: the logo loader, looping (the coin drops into the chai again and again) until the
 * page is ready, in the space the page will fill. It fades in so a very quick load barely
 * shows it. `rows` is kept so call sites don't change; nothing uses it now.
 */
export function Loading(_: { rows?: number }) {
  return (
    <Animated.View entering={nativeOnly(FadeIn.duration(200))} style={styles.loader}>
      <LogoLoader size={64} />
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
  scene,
  title,
  body,
  primary,
  secondary,
}: {
  /** Three small receipts fanned out, each marked with an icon in a tag color. */
  art?: [Art, Art, Art];
  /** A picture for this kind of place instead of the receipts (which mean "your tab"). */
  scene?: Scene;
  title: string;
  body: string;
  primary?: Action;
  secondary?: Action;
}) {
  return (
    <View style={styles.empty}>
      {scene ? (
        <View style={styles.art}>
          <EmptyArt scene={scene} />
        </View>
      ) : (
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
      )}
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

export function ErrorState({
  error,
  onRetry,
  title = 'Couldn’t load your tab',
}: {
  error: Error;
  onRetry: () => void;
  /** What failed to load, when it isn't the tab itself. */
  title?: string;
}) {
  return (
    <EmptyState
      scene="torn"
      title={title}
      body={error.message}
      primary={{ label: 'Try again', icon: 'reset', onPress: onRetry }}
    />
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.ink },
  loader: { alignItems: 'center', paddingTop: Spacing.six + Spacing.five },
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
