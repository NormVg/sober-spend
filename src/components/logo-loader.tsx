/**
 * The logo loader: the Sober Spend mark, redrawn in react-native-svg, with the rupee dropping
 * into the chai on a seamless loop. Use it for full-screen waits (boot, the first moment of a
 * page load, waiting on Google); in-button waits keep their label ("Saving…").
 *
 * The drawing is `assets/brand/logo-transparent.svg`, element for element, same colours. That
 * file wraps everything in `translate(6 5) scale(.88)`; the numbers below are in its inner units.
 *
 * Back (drawn first, behind the coin):
 *   1. ellipse 50,36 r23×5.2 #FBE3C8 — the glass mouth, the froth-coloured rim seen from above
 *   2. ellipse 50,36.7 r20×3.7 #EBA95C — the tea surface
 *   3. same ellipse, stroke #F8D9A8 1.6 — the froth ring where the tea meets the glass
 *   4. arc M27 36 A23 5.2 (sweep 1) #2A0E0C 3.2 — the dark outline of the rim's back half
 *   5. arc M35 36.7 A15 2.3 (sweep 1) #FFE2B4 1 — inner highlight on the surface, back half
 *   6. arc M32.4 37 A17.6 2.9 (sweep 1) #F6C27E .7 op .9 — outer highlight, back half
 * Coin (clipped by `mabove`, the rect y < 36.7, so its lower part is "in" the tea):
 *   7. circle 52.6,30.5 r12, rect 49.4,18.5 3.2×24, circle 49.4,30.5 r12, all #2A0E0C fill and
 *      stroke 2.8 — the dark outline of the coin seen slightly side-on (its thickness)
 *   8. circle 52.6,30.5 r12 + rect, #C98320 — the coin's edge (the back face, showing as a rim)
 *   9. eleven short strokes x≈54–64 #9A5F12 .55 — the milled ridges on that edge
 *  10. circle 49.4,30.5 r12 #F8C246 — the coin face; stroke #B87516 .9 — its outer line
 *  11. circle r8.8 stroke #E0A030 1, and the same nudged (-.5,-.5) #FFE7A0 .5 — the inner ring
 *      and its light catch
 *  12. arc M40.2 26.9 … #FFF6D2 1.5 + dot 47,20.9 r.7 — the shine on the face, top left
 *  13. the ₹ glyph path twice: #FFE7A0 nudged (.45,.5) as an emboss highlight, then #6B3A0C
 * Front (drawn over the coin):
 *  14. arcs 5 and 6 again with sweep 0 — the highlights' front halves
 *  15. glass body path (rim front arc → tapered sides → rounded base) #FBE3C8 — the glass
 *  16. inside the `mbody` clip: tea #E0923A from y 44.5; froth band #F8D9A8 4.6 high; six froth
 *      bubbles #FFF0DF; a #C9752B op .35 shade line under the froth; a #C9752B op .55 facet;
 *      the six faceted panels of a cutting-chai glass (#F0AE5E / #E0923A / #C9752B) with
 *      their #FFF0DF op .7 glints; a white op .75 streak on the left wall
 *  17. the facet ring y 60 (#2A0E0C 3) and five facet lines down to the base (#2A0E0C 2.3)
 *  18. the glass outline: body path stroked #2A0E0C 3.4
 *  19. white op .9 arc at the lower-left rim — the glass's lip highlight
 *  20. two four-point sparkles #2A0E0C (left of the rim, right of the glass) and two gold dots
 *      #D8952A — the logo's surrounding sparkle
 *
 * How it moves: three stacked layers (back, coin, front), so the coin can travel between the
 * glass's back and front. The coin moves inside a View whose bottom edge is the `mabove` line
 * (overflow hidden), so the clip stays put while the coin moves, exactly like the SVG's
 * clipPath. Only transforms and opacity animate, on Views, on the UI thread: no per-frame
 * render and no SVG attribute animation (react-native-svg transform props aren't animatable
 * the same way on native and web).
 */
import { useEffect, useId } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  ReduceMotion,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import Svg, { Circle, ClipPath, Defs, Ellipse, G, Path, Rect } from 'react-native-svg';

import { type Channel, COIN_LIFT, loopChannels, POSE } from './logo-loader-loop';

// Timing and easing of each phase: see `logo-loader-loop.ts` (PHASES, RIPPLE_*, COIN_*).

/** Settling: ease-out. Falling: ease-in. */
const EASE_OUT = Easing.bezier(0.22, 1, 0.36, 1);
const EASE_IN = Easing.bezier(0.4, 0, 1, 1);

/** Turns a channel into a repeating Reanimated animation. */
function loop(channel: Channel) {
  const steps = channel.segments.map((s) =>
    withTiming(s.to, {
      duration: s.ms,
      easing: s.ease === 'in' ? EASE_IN : s.ease === 'out' ? EASE_OUT : Easing.linear,
    }),
  );
  return withRepeat(withSequence(...steps), -1, false);
}

/** The same steps, played once, ending on the resting pose. */
function once(channel: Channel) {
  const steps = channel.segments.map((s) =>
    withTiming(s.to, {
      duration: s.ms,
      easing: s.ease === 'in' ? EASE_IN : s.ease === 'out' ? EASE_OUT : Easing.linear,
    }),
  );
  return withSequence(...steps);
}

// ── Geometry ─────────────────────────────────────────────────────────────────────────────────

/** The SVG's outer transform: inner unit → viewBox unit is ×0.88, offset (6, 5). */
const K = 0.88;
/** The `mabove` clip's bottom edge (inner y 36.7) in viewBox units. */
const SURFACE_Y = 5 + 36.7 * K;
/** The ripple ring's box, in inner units, centred on the tea surface (50, 36.7). */
const RIPPLE_W = 44;
const RIPPLE_H = 10;

const BODY = 'M27 36 A23 5.2 0 0 0 73 36 L66.2 84 Q65.6 88.5 61 88.5 L39 88.5 Q34.4 88.5 33.8 84 Z';
const RUPEE =
  'M45.2 25.3 H53.8 M45.2 28.3 H53.8 M45.4 25.3 H47.6 C52.0 25.3 52.0 31.9 47.6 31.9 H46.0 L52.4 36.9';
const RIDGES = [
  [54.05, 19.32],
  [56.58, 20.67],
  [58.72, 22.59],
  [60.34, 24.96],
  [61.36, 27.65],
  [61.7, 30.5],
  [61.36, 33.35],
  [60.34, 36.04],
  [58.72, 38.41],
  [56.58, 40.33],
  [54.05, 41.68],
] as const;
const BUBBLES = [
  [33.5, 46.3, 0.8],
  [40, 47.2, 0.6],
  [47.5, 46.1, 0.75],
  [56, 47.3, 0.6],
  [62.5, 46.4, 0.8],
  [67, 47.4, 0.55],
] as const;
/** The six glass panels: [path, fill, glint path or null]. */
const PANELS = [
  ['M30.36 60 L36.91 60 L39.57 88.5 L34.35 88.5 Z', '#F0AE5E', 'M32.44 63 L35.89 84.5'],
  ['M36.91 60 L43.45 60 L44.78 88.5 L39.57 88.5 Z', '#E0923A', 'M38.99 63 L41.11 84.5'],
  ['M43.45 60 L50.00 60 L50.00 88.5 L44.78 88.5 Z', '#F0AE5E', 'M45.53 63 L46.32 84.5'],
  ['M50.00 60 L56.55 60 L55.22 88.5 L50.00 88.5 Z', '#E0923A', 'M52.08 63 L51.54 84.5'],
  ['M56.55 60 L63.09 60 L60.43 88.5 L55.22 88.5 Z', '#C9752B', null],
  ['M63.09 60 L69.64 60 L65.65 88.5 L60.43 88.5 Z', '#C9752B', null],
] as const;
const FACET_LINES = [
  'M36.91 60 L39.52 88',
  'M43.45 60 L44.76 88',
  'M50.00 60 L50.00 88',
  'M56.55 60 L55.24 88',
  'M63.09 60 L60.48 88',
];
const OUTER = 'translate(6 5) scale(.88)';

// ── Component ───────────────────────────────────────────────────────────────────────────────

/**
 * The logo, looping: the coin lifts, drops into the chai with one ripple, and a new one
 * settles in its place. With Reduce motion on, the logo holds still and only breathes.
 *
 * `mode`:
 *   loop   the wait mark (default)
 *   once   one drop, then still: money gone into the chai, "paid" (settled up). Replays when
 *          `playKey` changes.
 *   still  the drawn logo; with `lift` (0–1) the coin rises out of the tea as it grows, e.g.
 *          following a pull-to-refresh.
 */
export function LogoLoader({
  size = 64,
  label = 'Loading',
  mode = 'loop',
  playKey = 0,
  lift,
}: {
  size?: number;
  label?: string;
  mode?: 'loop' | 'once' | 'still';
  playKey?: number;
  lift?: SharedValue<number>;
}) {
  const reduced = useReducedMotion();
  // SVG ids are global on the web: keep each loader's clip its own.
  const bodyClip = `mbody-${useId().replace(/[^a-zA-Z0-9]/g, '')}`;

  const coinY = useSharedValue(POSE.coinY);
  const coinOpacity = useSharedValue(POSE.coinOpacity);
  const rippleScale = useSharedValue(POSE.rippleScale);
  const rippleOpacity = useSharedValue(POSE.rippleOpacity);
  const breath = useSharedValue(1);
  const noLift = useSharedValue(0);
  const raise = lift ?? noLift;

  useEffect(() => {
    if (mode === 'still') return;
    if (reduced && mode === 'once') return;
    if (mode === 'once') {
      const channels = loopChannels();
      coinY.set(once(channels.coinY));
      coinOpacity.set(once(channels.coinOpacity));
      rippleScale.set(once(channels.rippleScale));
      rippleOpacity.set(once(channels.rippleOpacity));
      return () => {
        for (const v of [coinY, coinOpacity, rippleScale, rippleOpacity]) cancelAnimation(v);
      };
    }
    if (reduced) {
      // Opacity only, and it's on purpose, so it runs even with Reduce motion on.
      const calm = {
        duration: 900,
        easing: Easing.inOut(Easing.quad),
        reduceMotion: ReduceMotion.Never,
      };
      breath.set(withRepeat(withSequence(withTiming(0.55, calm), withTiming(1, calm)), -1, false));
    } else {
      const channels = loopChannels();
      coinY.set(loop(channels.coinY));
      coinOpacity.set(loop(channels.coinOpacity));
      rippleScale.set(loop(channels.rippleScale));
      rippleOpacity.set(loop(channels.rippleOpacity));
    }
    return () => {
      for (const v of [coinY, coinOpacity, rippleScale, rippleOpacity, breath]) cancelAnimation(v);
    };
  }, [mode, playKey, reduced, coinY, coinOpacity, rippleScale, rippleOpacity, breath]);

  const u = size / 100; // points per viewBox unit
  const coinStyle = useAnimatedStyle(() => ({
    opacity: coinOpacity.value,
    transform: [{ translateY: (coinY.value - Math.min(1, raise.value) * COIN_LIFT * 1.6) * K * u }],
  }));
  const rippleStyle = useAnimatedStyle(() => ({
    opacity: rippleOpacity.value,
    transform: [{ scale: rippleScale.value }],
  }));
  const breathStyle = useAnimatedStyle(() => ({ opacity: breath.value }));

  const layer = { width: size, height: size };

  return (
    <Animated.View
      style={[layer, breathStyle]}
      accessible
      accessibilityRole={mode === 'loop' ? 'progressbar' : 'image'}
      accessibilityLabel={label}>
      {/* Back: the mouth of the glass, the tea surface, the rim's back half. */}
      <Svg width={size} height={size} viewBox="0 0 100 100" style={styles.abs}>
        <G transform={OUTER}>
          <Ellipse cx={50} cy={36} rx={23} ry={5.2} fill="#FBE3C8" />
          <Ellipse cx={50} cy={36.7} rx={20} ry={3.7} fill="#EBA95C" />
          <Ellipse
            cx={50}
            cy={36.7}
            rx={20}
            ry={3.7}
            fill="none"
            stroke="#F8D9A8"
            strokeWidth={1.6}
          />
          <Path
            d="M27 36 A23 5.2 0 0 1 73 36"
            fill="none"
            stroke="#2A0E0C"
            strokeWidth={3.2}
            strokeLinecap="round"
          />
          <Path
            d="M35 36.7 A15 2.3 0 0 1 65 36.7"
            fill="none"
            stroke="#FFE2B4"
            strokeWidth={1}
            strokeLinecap="round"
          />
          <Path
            d="M32.4 37 A17.6 2.9 0 0 1 67.6 37"
            fill="none"
            stroke="#F6C27E"
            strokeWidth={0.7}
            strokeLinecap="round"
            opacity={0.9}
          />
        </G>
      </Svg>

      {/* The ripple: a thin ring on the tea surface. */}
      <Animated.View
        style={[
          styles.abs,
          {
            left: (50 - (RIPPLE_W / 2) * K) * u,
            top: (SURFACE_Y - (RIPPLE_H / 2) * K) * u,
            width: RIPPLE_W * K * u,
            height: RIPPLE_H * K * u,
          },
          rippleStyle,
        ]}>
        <Svg
          width={RIPPLE_W * K * u}
          height={RIPPLE_H * K * u}
          viewBox={`${-RIPPLE_W / 2} ${-RIPPLE_H / 2} ${RIPPLE_W} ${RIPPLE_H}`}>
          <Ellipse cx={0} cy={0} rx={20} ry={3.7} fill="none" stroke="#FFE2B4" strokeWidth={1} />
        </Svg>
      </Animated.View>

      {/* The coin, clipped at the surface line (the SVG's `mabove`). */}
      <View style={[styles.abs, styles.clip, { width: size, height: SURFACE_Y * u }]}>
        <Animated.View style={[styles.abs, layer, coinStyle]}>
          <Svg width={size} height={size} viewBox="0 0 100 100">
            <G transform={OUTER}>
              <Coin />
            </G>
          </Svg>
        </Animated.View>
      </View>

      {/* Front: the glass and the tea in it, drawn over the coin. */}
      <Svg width={size} height={size} viewBox="0 0 100 100" style={styles.abs}>
        <Defs>
          <ClipPath id={bodyClip}>
            <Path d={BODY} />
          </ClipPath>
        </Defs>
        <G transform={OUTER}>
          <Path
            d="M35 36.7 A15 2.3 0 0 0 65 36.7"
            fill="none"
            stroke="#FFE2B4"
            strokeWidth={1}
            strokeLinecap="round"
          />
          <Path
            d="M32.4 37 A17.6 2.9 0 0 0 67.6 37"
            fill="none"
            stroke="#F6C27E"
            strokeWidth={0.7}
            strokeLinecap="round"
            opacity={0.9}
          />
          <Path d={BODY} fill="#FBE3C8" />
          <G clipPath={`url(#${bodyClip})`}>
            <Rect x={0} y={44.5} width={100} height={50} fill="#E0923A" />
            <Rect x={0} y={44.5} width={100} height={4.6} fill="#F8D9A8" />
            {BUBBLES.map(([cx, cy, r]) => (
              <Circle key={cx} cx={cx} cy={cy} r={r} fill="#FFF0DF" />
            ))}
            <Rect x={0} y={49.1} width={100} height={1.4} fill="#C9752B" opacity={0.35} />
            <Path d="M62.18 49 L71.18 49 L69.64 60 L60.64 60 Z" fill="#C9752B" opacity={0.55} />
            {PANELS.map(([d, fill, glint]) => (
              <G key={d}>
                <Path d={d} fill={fill} />
                {glint && (
                  <Path
                    d={glint}
                    stroke="#FFF0DF"
                    strokeWidth={1.1}
                    strokeLinecap="round"
                    opacity={0.7}
                  />
                )}
              </G>
            ))}
            <Path
              d="M30.02 40.5 L32.14 57"
              stroke="#FFFFFF"
              strokeWidth={2}
              strokeLinecap="round"
              opacity={0.75}
            />
          </G>
          <Path d="M30.36 60 L69.64 60" stroke="#2A0E0C" strokeWidth={3} strokeLinecap="round" />
          {FACET_LINES.map((d) => (
            <Path key={d} d={d} stroke="#2A0E0C" strokeWidth={2.3} strokeLinecap="round" />
          ))}
          <Path d={BODY} fill="none" stroke="#2A0E0C" strokeWidth={3.4} strokeLinejoin="round" />
          <Path
            d="M30.5 39 A23 5.2 0 0 0 39 40.6"
            fill="none"
            stroke="#FFFFFF"
            strokeWidth={1.3}
            strokeLinecap="round"
            opacity={0.9}
          />
          <Path
            d="M19.5 22.4 Q20.42 26.08 24.1 27 Q20.42 27.92 19.5 31.6 Q18.58 27.92 14.9 27 Q18.58 26.08 19.5 22.4Z"
            fill="#2A0E0C"
          />
          <Path
            d="M82 51.2 Q82.76 54.24 85.8 55 Q82.76 55.76 82 58.8 Q81.24 55.76 78.2 55 Q81.24 54.24 82 51.2Z"
            fill="#2A0E0C"
          />
          <Circle cx={28.5} cy={15.5} r={2.2} fill="#D8952A" />
          <Circle cx={80.5} cy={68} r={1.9} fill="#D8952A" />
        </G>
      </Svg>
    </Animated.View>
  );
}

/** The gold rupee coin, seen slightly side-on (elements 7–13 above). */
function Coin() {
  return (
    <>
      <Circle cx={52.6} cy={30.5} r={12} fill="#2A0E0C" stroke="#2A0E0C" strokeWidth={2.8} />
      <Rect
        x={49.4}
        y={18.5}
        width={3.2}
        height={24}
        fill="#2A0E0C"
        stroke="#2A0E0C"
        strokeWidth={2.8}
      />
      <Circle cx={49.4} cy={30.5} r={12} fill="#2A0E0C" stroke="#2A0E0C" strokeWidth={2.8} />
      <Circle cx={52.6} cy={30.5} r={12} fill="#C98320" />
      <Rect x={49.4} y={18.5} width={3.2} height={24} fill="#C98320" />
      {RIDGES.map(([x, y]) => (
        <Path
          key={y}
          d={`M${x} ${y} h2.6`}
          stroke="#9A5F12"
          strokeWidth={0.55}
          strokeLinecap="round"
        />
      ))}
      <Circle cx={49.4} cy={30.5} r={12} fill="#F8C246" />
      <Circle cx={49.4} cy={30.5} r={12} fill="none" stroke="#B87516" strokeWidth={0.9} />
      <Circle cx={49.4} cy={30.5} r={8.8} fill="none" stroke="#E0A030" strokeWidth={1} />
      <Circle
        cx={49.4}
        cy={30.5}
        r={8.8}
        fill="none"
        stroke="#FFE7A0"
        strokeWidth={0.5}
        transform="translate(-.5 -.5)"
      />
      <Path
        d="M40.2 26.9 A9.8 9.8 0 0 1 44.8 21.9"
        fill="none"
        stroke="#FFF6D2"
        strokeWidth={1.5}
        strokeLinecap="round"
      />
      <Circle cx={47} cy={20.9} r={0.7} fill="#FFF6D2" />
      <Path
        d={RUPEE}
        fill="none"
        stroke="#FFE7A0"
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
        transform="translate(.45 .5)"
      />
      <Path
        d={RUPEE}
        fill="none"
        stroke="#6B3A0C"
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </>
  );
}

const styles = StyleSheet.create({
  abs: { position: 'absolute', left: 0, top: 0 },
  clip: { overflow: 'hidden' },
});
