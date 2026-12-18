/**
 * Confetti, for the rare moments only (settled up with everyone, a month under budget, the
 * first friend). Everyday successes never get it, so it keeps meaning something.
 *
 * Ledger confetti: thin paper slips in the app's colours and a few gold coins (the logo's),
 * bursting up and out from one point, then arcing down and fading, the way paper falls: no
 * bounce, no loop. One shared clock drives every piece on the UI thread, so 40 pieces cost one
 * animation. Reduce motion: nothing falls.
 */
import { useEffect, useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';

import { Colors } from '@/constants/theme';
import { CATEGORY_META } from '@/features/ledger/categories';

const PALETTE = [
  Colors.blush,
  Colors.rule,
  Colors.owed,
  CATEGORY_META.food.color,
  CATEGORY_META.travel.color,
  CATEGORY_META.stay.color,
  CATEGORY_META.bills.color,
];
const COIN = '#F8C246';
const COIN_EDGE = '#C98320';
const DURATION = 1900;

type Piece = {
  vx: number;
  vy: number;
  spin: number;
  w: number;
  h: number;
  color: string;
  coin: boolean;
  sway: number;
};

/** A seeded random so a burst looks the same each time it's replayed with the same seed. */
function seeded(seed: number) {
  let s = seed >>> 0 || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 2 ** 32;
  };
}

function makePieces(count: number, seed: number): Piece[] {
  const r = seeded(seed);
  return Array.from({ length: count }, (_, i) => {
    const coin = i % 7 === 0;
    const angle = -Math.PI / 2 + (r() - 0.5) * Math.PI * 0.95; // mostly up, fanned out
    const speed = 380 + r() * 380;
    return {
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      spin: (r() - 0.5) * 900,
      w: coin ? 10 : 5 + r() * 4,
      h: coin ? 10 : 10 + r() * 8,
      color: PALETTE[Math.floor(r() * PALETTE.length)],
      coin,
      sway: 8 + r() * 18,
    };
  });
}

function Bit({ piece, clock }: { piece: Piece; clock: SharedValue<number> }) {
  const style = useAnimatedStyle(() => {
    const t = clock.value * (DURATION / 1000); // seconds
    const gravity = 900;
    const drag = Math.exp(-1.6 * t); // paper slows quickly in air
    const x = (piece.vx * (1 - drag)) / 1.6 + Math.sin(t * 6) * piece.sway * Math.min(1, t * 2);
    const y = (piece.vy * (1 - drag)) / 1.6 + 0.5 * gravity * t * t * 0.55;
    const fade = clock.value < 0.65 ? 1 : 1 - (clock.value - 0.65) / 0.35;
    return {
      opacity: clock.value === 0 ? 0 : fade,
      transform: [
        { translateX: x },
        { translateY: y },
        { rotate: `${piece.spin * t}deg` },
        // Slips flip as they fall: their width narrows and widens.
        { scaleX: piece.coin ? Math.abs(Math.cos(t * 5)) * 0.8 + 0.2 : Math.cos(t * 7) },
      ],
    };
  });
  return (
    <Animated.View
      style={[
        styles.bit,
        {
          width: piece.w,
          height: piece.h,
          marginLeft: -piece.w / 2,
          marginTop: -piece.h / 2,
          backgroundColor: piece.coin ? COIN : piece.color,
          borderRadius: piece.coin ? piece.w / 2 : 1.5,
          borderWidth: piece.coin ? 1.5 : 0,
          borderColor: COIN_EDGE,
        },
        style,
      ]}
    />
  );
}

/**
 * A burst from (`x`, `y`) inside its parent (absolute fill, touches pass through). Bursts
 * again each time `playKey` changes.
 */
export function Confetti({
  playKey = 0,
  x = '50%',
  y = '40%',
  count = 40,
  delay = 0,
}: {
  playKey?: number;
  x?: `${number}%` | number;
  y?: `${number}%` | number;
  count?: number;
  delay?: number;
}) {
  const reduced = useReducedMotion();
  const clock = useSharedValue(0);
  // Pieces are random once per burst: the QR-matrix rule's cousin, so useMemo is on purpose.
  const pieces = useMemo(() => makePieces(count, playKey + 11), [count, playKey]);

  useEffect(() => {
    if (reduced) return;
    clock.set(0);
    const id = setTimeout(
      () => clock.set(withTiming(1, { duration: DURATION, easing: Easing.linear })),
      delay,
    );
    return () => clearTimeout(id);
  }, [playKey, delay, reduced, clock]);

  if (reduced) return null;
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <View style={[styles.origin, { left: x, top: y }]}>
        {pieces.map((p, i) => (
          <Bit key={`${playKey}-${i}`} piece={p} clock={clock} />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  origin: { position: 'absolute', width: 0, height: 0 },
  bit: { position: 'absolute', left: 0, top: 0 },
});
