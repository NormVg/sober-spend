/**
 * Micro-interactions: small, calm movements that answer how a moment should feel. Each one is
 * quiet on its own; together they make the app feel like it noticed. Same rules as `motion.tsx`:
 * no bounce, no overshoot, glides that land softly, nothing a person triggers runs past 300ms
 * (a celebration like "settled up" may take longer because nobody waits on it).
 *
 * The moments, and what each should feel like:
 *   DrawnCheck   saved            satisfaction: the tick draws itself, left to right
 *   SwapIcon     copied           a small "got it": copy turns into a tick, then back
 *   useNudge     can't use yet    "not quite": a short sideways nudge, never a shake
 *   RiseDigits   typing an amount building: each new digit rises into its place
 *   MeetAvatars  friend added     warmth: two people slide together and overlap
 *   GroupSeats   group created    a new table: you, and seats sliding out for friends
 *   ScanLock     code recognised  "got it": the viewfinder corners close in on the code
 *   SweepFill    kind guessed     "it knew": the guessed chip fills with its colour, once
 *   PulseOnce    over budget      concern without alarm: the marker breathes once, then rests
 */
import { useEffect, useState } from 'react';
import { StyleSheet, Text as RNText, View, type StyleProp, type TextStyle } from 'react-native';
import Animated, {
  Easing,
  FadeIn,
  FadeInDown,
  FadeOut,
  LinearTransition,
  useAnimatedProps,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';

import { Colors, Radius } from '@/constants/theme';

import { Avatar } from './avatar';
import { Icon, type IconName } from './icon';
import { Curves, nativeOnly } from './motion';

const glide = Easing.bezier(0.22, 1, 0.36, 1);
const AnimatedPath = Animated.createAnimatedComponent(Path);

/** A tick that draws itself in one stroke. Replays when `playKey` changes. */
export function DrawnCheck({
  size = 14,
  color = Colors.blush,
  stroke = 2.4,
  playKey = 0,
  delay = 60,
}: {
  size?: number;
  color?: string;
  stroke?: number;
  playKey?: number;
  delay?: number;
}) {
  // The tick's path, in a 24-unit box; LENGTH is its drawn length, a little over.
  const LENGTH = 22;
  const drawn = useSharedValue(0);
  const reduced = useReducedMotion();
  useEffect(() => {
    if (reduced) {
      drawn.set(1);
      return;
    }
    drawn.set(0);
    drawn.set(withDelay(delay, withTiming(1, { duration: 240, easing: glide })));
  }, [playKey, delay, reduced, drawn]);
  const props = useAnimatedProps(() => ({ strokeDashoffset: LENGTH * (1 - drawn.value) }));
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <AnimatedPath
        d="M5 12.5 L10 17.5 L19 7"
        fill="none"
        stroke={color}
        strokeWidth={stroke * (24 / size) * 0.6}
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeDasharray={LENGTH}
        animatedProps={props}
      />
    </Svg>
  );
}

/** One icon that turns into another (copy → check) with a short crossfade and a slight
 *  grow, so the change reads as a reply rather than a flicker. */
export function SwapIcon({
  from,
  to,
  swapped,
  size = 20,
  color = Colors.text,
  toColor = Colors.blush,
}: {
  from: IconName;
  to: IconName;
  swapped: boolean;
  size?: number;
  color?: string;
  toColor?: string;
}) {
  const t = useSharedValue(swapped ? 1 : 0);
  useEffect(() => {
    t.set(withTiming(swapped ? 1 : 0, Curves.state));
  }, [swapped, t]);
  const a = useAnimatedStyle(() => ({
    opacity: 1 - t.value,
    transform: [{ scale: 1 - 0.2 * t.value }],
  }));
  const b = useAnimatedStyle(() => ({
    opacity: t.value,
    transform: [{ scale: 0.8 + 0.2 * t.value }],
  }));
  return (
    <View style={{ width: size, height: size }}>
      <Animated.View style={[StyleSheet.absoluteFill, a]}>
        <Icon name={from} size={size} color={color} />
      </Animated.View>
      <Animated.View style={[StyleSheet.absoluteFill, b]}>
        <Icon name={to} size={size} color={toColor} />
      </Animated.View>
    </View>
  );
}

/** For "copied": true for a moment after `copy()`, then false again. */
export function useBriefly(ms = 1400): [boolean, () => void] {
  const [on, setOn] = useState(false);
  useEffect(() => {
    if (!on) return;
    const id = setTimeout(() => setOn(false), ms);
    return () => clearTimeout(id);
  }, [on, ms]);
  return [on, () => setOn(true)];
}

/**
 * "Not quite": a short sideways nudge (two small, damped moves, eased, no spring) for input
 * that can't be used yet. Returns the style to put on the thing and the function that nudges.
 */
export function useNudge(): [ReturnType<typeof useAnimatedStyle>, () => void] {
  const x = useSharedValue(0);
  const reduced = useReducedMotion();
  const style = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }] }));
  const nudge = () => {
    if (reduced) return;
    const step = (to: number, duration: number) =>
      withTiming(to, { duration, easing: Easing.inOut(Easing.quad) });
    x.set(withSequence(step(6, 60), step(-4, 80), step(2, 70), step(0, 60)));
  };
  return [style, nudge];
}

/** Text whose new characters rise into place as they're typed (an amount being entered).
 *  Removed characters fade; the rest close up with a glide. */
export function RiseDigits({ text, style }: { text: string; style?: StyleProp<TextStyle> }) {
  return (
    <View style={styles.row}>
      {text.split('').map((ch, i) => (
        <Animated.View
          key={i}
          entering={nativeOnly(
            FadeInDown.duration(180)
              .easing(glide)
              .withInitialValues({ transform: [{ translateY: 10 }] }),
          )}
          exiting={nativeOnly(FadeOut.duration(120))}
          layout={nativeOnly(LinearTransition.duration(180).easing(glide))}>
          <RNText style={style}>{ch}</RNText>
        </Animated.View>
      ))}
    </View>
  );
}

/** Two people meeting: they start apart and slide together until they overlap, with a soft
 *  blush ring appearing around the pair. Replays when `playKey` changes. */
export function MeetAvatars({
  a,
  b,
  size = 56,
  playKey = 0,
}: {
  a: { name: string; image?: string | null };
  b: { name: string; image?: string | null };
  size?: number;
  playKey?: number;
}) {
  const t = useSharedValue(0);
  const reduced = useReducedMotion();
  useEffect(() => {
    if (reduced) {
      t.set(1);
      return;
    }
    t.set(0);
    t.set(withDelay(120, withTiming(1, { duration: 520, easing: glide })));
  }, [playKey, reduced, t]);
  const gap = size * 0.9;
  const left = useAnimatedStyle(() => ({ transform: [{ translateX: -gap * (1 - t.value) }] }));
  const right = useAnimatedStyle(() => ({ transform: [{ translateX: gap * (1 - t.value) }] }));
  const ring = useAnimatedStyle(() => ({ opacity: Math.max(0, t.value - 0.6) / 0.4 }));
  // The pair is two avatars with a 3pt cut each, overlapping by a quarter; the ring keeps the
  // same gap on every side of it.
  const pad = 6;
  const pairW = (size + 6) * 2 - size * 0.25;
  const ringW = pairW + pad * 2;
  const ringH = size + 6 + pad * 2;
  return (
    <View style={[styles.meet, { width: size * 3.2, height: ringH }]}>
      <Animated.View
        style={[styles.ring, { width: ringW, height: ringH, borderRadius: ringH / 2 }, ring]}
      />
      <Animated.View style={[{ marginRight: -size * 0.25 }, left]}>
        <View style={[styles.avatarCut, { borderRadius: size }]}>
          <Avatar name={a.name} image={a.image} size={size} />
        </View>
      </Animated.View>
      <Animated.View style={right}>
        <View style={[styles.avatarCut, { borderRadius: size }]}>
          <Avatar name={b.name} image={b.image} size={size} />
        </View>
      </Animated.View>
    </View>
  );
}

/**
 * A new group as a table: the people in it, and empty dashed seats for the friends still to
 * come. Everyone starts in the middle and slides out to their place, one after another, the
 * middle first. Replays when `playKey` changes.
 */
export function GroupSeats({
  members,
  seats = 4,
  size = 52,
  playKey = 0,
}: {
  members: { name: string; image?: string | null }[];
  /** How many places to show in all: the members, then empty seats. */
  seats?: number;
  size?: number;
  playKey?: number;
}) {
  const shown = members.slice(0, seats);
  const places: ({ name: string; image?: string | null } | null)[] = [
    ...shown,
    ...Array.from({ length: Math.max(0, seats - shown.length) }, () => null),
  ];
  // Members sit in the middle, seats spread to either side: order outward from the centre.
  const order = places.map((_, i) => i);
  const centre = (places.length - 1) / 2;
  const slots = [...order].sort((a, b) => Math.abs(a - centre) - Math.abs(b - centre));
  const step = size * 0.78;
  return (
    <View style={[styles.seats, { width: step * (places.length - 1) + size, height: size + 6 }]}>
      {places.map((person, i) => {
        const slot = slots[i];
        return (
          <Seat
            key={i}
            person={person}
            size={size}
            x={(slot - centre) * step}
            delay={120 + i * 90}
            playKey={playKey}
            z={places.length - i}
          />
        );
      })}
    </View>
  );
}

function Seat({
  person,
  size,
  x,
  delay,
  playKey,
  z,
}: {
  person: { name: string; image?: string | null } | null;
  size: number;
  x: number;
  delay: number;
  playKey: number;
  z: number;
}) {
  const t = useSharedValue(0);
  const reduced = useReducedMotion();
  useEffect(() => {
    if (reduced) {
      t.set(1);
      return;
    }
    t.set(0);
    t.set(withDelay(delay, withTiming(1, { duration: 420, easing: glide })));
  }, [playKey, delay, reduced, t]);
  const style = useAnimatedStyle(() => ({
    opacity: Math.min(1, t.value * 1.6),
    transform: [{ translateX: x * t.value }],
  }));
  return (
    <Animated.View style={[styles.seat, { zIndex: z, marginLeft: -size / 2 - 3 }, style]}>
      {person ? (
        <View style={[styles.avatarCut, { borderRadius: size }]}>
          <Avatar name={person.name} image={person.image} size={size} />
        </View>
      ) : (
        <View style={[styles.avatarCut, { borderRadius: size }]}>
          <View style={[styles.emptySeat, { width: size, height: size, borderRadius: size / 2 }]}>
            <Icon name="plus" size={size * 0.34} color={Colors.faint} />
          </View>
        </View>
      )}
    </Animated.View>
  );
}

/** Viewfinder corners. When `locked`, they close in a little and turn blush: the code is
 *  read. */
export function ScanLock({ locked, size = 220 }: { locked: boolean; size?: number }) {
  const t = useSharedValue(locked ? 1 : 0);
  useEffect(() => {
    t.set(withTiming(locked ? 1 : 0, { duration: 220, easing: glide }));
  }, [locked, t]);
  const inset = size * 0.08;
  const tl = useAnimatedStyle(() => ({
    transform: [{ translateX: inset * t.value }, { translateY: inset * t.value }],
  }));
  const tr = useAnimatedStyle(() => ({
    transform: [{ translateX: -inset * t.value }, { translateY: inset * t.value }],
  }));
  const bl = useAnimatedStyle(() => ({
    transform: [{ translateX: inset * t.value }, { translateY: -inset * t.value }],
  }));
  const br = useAnimatedStyle(() => ({
    transform: [{ translateX: -inset * t.value }, { translateY: -inset * t.value }],
  }));
  const color = locked ? Colors.blush : Colors.text;
  const arm = size * 0.2;
  const line = { borderColor: color, width: arm, height: arm, position: 'absolute' as const };
  return (
    <View style={{ width: size, height: size }}>
      <Animated.View
        style={[line, styles.tl, { top: 0, left: 0, borderTopLeftRadius: Radius.md }, tl]}
      />
      <Animated.View
        style={[line, styles.tr, { top: 0, right: 0, borderTopRightRadius: Radius.md }, tr]}
      />
      <Animated.View
        style={[line, styles.bl, { bottom: 0, left: 0, borderBottomLeftRadius: Radius.md }, bl]}
      />
      <Animated.View
        style={[line, styles.br, { bottom: 0, right: 0, borderBottomRightRadius: Radius.md }, br]}
      />
    </View>
  );
}

/** A colour filling its container left to right, once: for a chip chosen for you. Put it
 *  first inside the chip, behind the label. Replays when `playKey` changes. */
export function SweepFill({ color, playKey = 0 }: { color: string; playKey?: number }) {
  const t = useSharedValue(0);
  const reduced = useReducedMotion();
  useEffect(() => {
    if (reduced) {
      t.set(1);
      return;
    }
    t.set(0);
    t.set(withDelay(200, withTiming(1, { duration: 420, easing: glide })));
  }, [playKey, reduced, t]);
  const style = useAnimatedStyle(() => ({ width: `${t.value * 100}%` }));
  return (
    <Animated.View
      pointerEvents="none"
      style={[StyleSheet.absoluteFill, { backgroundColor: color, right: undefined }, style]}
    />
  );
}

/** Breathes once (opacity down and back, slowly), then rests: for a marker that should be
 *  noticed, not shouted. Replays when `playKey` changes. */
export function PulseOnce({
  children,
  playKey = 0,
}: {
  children: React.ReactNode;
  playKey?: number;
}) {
  const o = useSharedValue(1);
  const s = useSharedValue(1);
  const reduced = useReducedMotion();
  useEffect(() => {
    if (reduced) return;
    const slow = { duration: 420, easing: Easing.inOut(Easing.quad) };
    o.set(withDelay(500, withSequence(withTiming(0.35, slow), withTiming(1, slow))));
    s.set(withDelay(500, withSequence(withTiming(1.6, slow), withTiming(1, slow))));
  }, [playKey, reduced, o, s]);
  const style = useAnimatedStyle(() => ({ opacity: o.value, transform: [{ scaleY: s.value }] }));
  return <Animated.View style={style}>{children}</Animated.View>;
}

/** A fade for words that arrive with a moment (the "Set from the payment code" hint). */
export const hintIn = (delay = 0) => nativeOnly(FadeIn.duration(240).delay(delay).easing(glide));

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'flex-end' },
  meet: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
  ring: {
    position: 'absolute',
    borderWidth: 1.5,
    borderColor: Colors.blush,
    borderCurve: 'continuous',
  },
  avatarCut: {
    borderWidth: 3,
    borderColor: Colors.ink,
    backgroundColor: Colors.ink,
    overflow: 'hidden',
  },
  seats: { justifyContent: 'center' },
  seat: { position: 'absolute', left: '50%' },
  emptySeat: {
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: Colors.faint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tl: { borderTopWidth: 3, borderLeftWidth: 3 },
  tr: { borderTopWidth: 3, borderRightWidth: 3 },
  bl: { borderBottomWidth: 3, borderLeftWidth: 3 },
  br: { borderBottomWidth: 3, borderRightWidth: 3 },
});
