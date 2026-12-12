/**
 * The app's motion language, in one place. Everything animates with these few springs and
 * curves so movement feels like one system. Reanimated respects the system "Reduce motion"
 * setting for all of them (ReduceMotion.System is its default).
 */
import { useEffect, useRef, useState } from 'react';
import {
  Platform,
  Pressable,
  type PressableProps,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import Animated, {
  Easing,
  FadeInDown,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

/**
 * No bounce anywhere: things glide and settle, they never overshoot. Movement uses an
 * ease-out-quint curve (fast start, long soft landing), which reads as calm and precise.
 */
const glide = Easing.bezier(0.22, 1, 0.36, 1);

/** Durations follow the UI rules: presses 120–180ms, state changes under 260ms, nothing a
 *  person triggers runs past 300ms. Only on-load reveals (a rule drawing in) run longer. */
export const Curves = {
  /** Things that travel: the tab indicator, a segmented thumb. */
  move: { duration: 280, easing: glide },
  /** Press down: quick. Release: a touch slower, so it settles. */
  pressIn: { duration: 110, easing: Easing.out(Easing.quad) },
  pressOut: { duration: 200, easing: glide },
  /** A rule drawing in when a screen first appears. */
  reveal: { duration: 520, easing: glide },
  /** Small state changes: a chip selecting, a label recoloring. */
  state: { duration: 200, easing: Easing.out(Easing.quad) },
  /** Things leaving: ease-in, quicker than they came. */
  exit: { duration: 160, easing: Easing.in(Easing.quad) },
} as const;

/** How rows rise into place. `index` staggers the first few so a list builds top-down. */
/**
 * Entering animations run on phones only. On the web, Reanimated hides an entering view
 * (visibility: hidden) until its animation starts, which can leave it hidden for good.
 */
export function nativeOnly<T>(animation: T): T | undefined {
  return Platform.OS === 'web' ? undefined : animation;
}

export function rowEntering(index = 0) {
  if (Platform.OS === 'web') return undefined;
  return FadeInDown.duration(260)
    .delay(Math.min(index, 8) * 35)
    .easing(glide)
    .withInitialValues({ transform: [{ translateY: 10 }] });
}

/** A calm entrance for one-off elements (empty-state art, the add button): fade and rise. */
export function riseIn(delay = 0) {
  if (Platform.OS === 'web') return undefined; // see nativeOnly
  return FadeInDown.duration(320)
    .delay(delay)
    .easing(glide)
    .withInitialValues({ transform: [{ translateY: 8 }] });
}

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

type PressableScaleProps = Omit<PressableProps, 'style'> & {
  style?: StyleProp<ViewStyle>;
  /** How far it shrinks while held. */
  scaleTo?: number;
};

/** A Pressable that dips slightly while held. Use for every tappable surface. */
export function PressableScale({
  scaleTo = 0.96,
  style,
  onPressIn,
  onPressOut,
  ...rest
}: PressableScaleProps) {
  const scale = useSharedValue(1);
  const animated = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  return (
    <AnimatedPressable
      {...rest}
      onPressIn={(e) => {
        scale.set(withTiming(scaleTo, Curves.pressIn));
        onPressIn?.(e);
      }}
      onPressOut={(e) => {
        scale.set(withTiming(1, Curves.pressOut));
        onPressOut?.(e);
      }}
      style={[style, animated]}
    />
  );
}

/**
 * Counts a number up to its value on first show, then from the previous value to each new one
 * (ease-out, so it decelerates into the real figure). Used for hero totals so a change is felt, not just seen. Jumps instantly with reduced motion.
 */
export function useCountUp(target: number, duration = 560): number {
  const reduceMotion = useReducedMotion();
  // First appearance counts up from zero; later changes count from the previous value.
  const [shown, setShown] = useState(reduceMotion ? target : 0);
  const from = useRef(reduceMotion ? target : 0);

  useEffect(() => {
    const start = from.current;
    if (reduceMotion || start === target) {
      from.current = target;
      setShown(target);
      return;
    }
    const startedAt = Date.now();
    let frame = 0;
    const tick = () => {
      const t = Math.min(1, (Date.now() - startedAt) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      const value = Math.round(start + (target - start) * eased);
      from.current = value;
      setShown(value);
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [target, duration, reduceMotion]);

  return shown;
}
