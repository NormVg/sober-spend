/**
 * The animated splash. Phones can only show a still image as their native splash, so this
 * takes over from it without a seam: it draws the same logo (`assets/images/logo-mark.png`, the
 * same drawing as the logo loader, same framing) at the same 120pt in the centre on the same
 * background, hides the native splash, then plays:
 *
 *   0ms     the coin lifts and drops into the chai; one ripple; a new coin settles
 *   520ms   as the coin meets the tea: the wordmark rises in below, the raspberry rule draws
 *   ≥1500ms once the app is ready: the whole layer fades away over the app, already drawn
 *
 * If the app still isn't ready when the drop ends (a slow network on the session check), the
 * logo keeps looping as the wait mark until it is. Reduce motion: the logo holds still, the
 * words fade in, and it fades out when ready. It plays on a cold start only.
 */
import * as SplashScreen from 'expo-splash-screen';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  FadeInDown,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { Colors, Spacing } from '@/constants/theme';

import { LogoLoader } from './logo-loader';
import { LOOP_MS, RIPPLE_AT } from './logo-loader-loop';
import { Wordmark } from './top-bar';

/** The native splash's background and logo width (app.json, expo-splash-screen). */
const NATIVE_BACKGROUND = '#0A0A0A';
const NATIVE_LOGO = 120;
/** The shortest the intro runs, so the drop and the words are seen even on a fast start. */
const MIN_MS = 1500;

const glide = Easing.bezier(0.22, 1, 0.36, 1);

export function SplashIntro({ ready, onDone }: { ready: boolean; onDone: () => void }) {
  const reduced = useReducedMotion();
  const [phase, setPhase] = useState<'drop' | 'wait'>('drop');
  const [minPassed, setMinPassed] = useState(false);
  const rule = useSharedValue(0);
  const layer = useSharedValue(1);

  // Take over from the native splash once this frame is on screen.
  const onLayout = () => {
    SplashScreen.hideAsync().catch(() => {
      // Already hidden (a fast refresh in development): nothing to take over.
    });
  };

  useEffect(() => {
    rule.set(withDelay(RIPPLE_AT, withTiming(1, { duration: 460, easing: glide })));
    const min = setTimeout(() => setMinPassed(true), MIN_MS);
    const drop = setTimeout(() => setPhase('wait'), LOOP_MS);
    return () => {
      clearTimeout(min);
      clearTimeout(drop);
    };
  }, [rule]);

  const leaving = ready && minPassed;
  useEffect(() => {
    if (!leaving) return;
    layer.set(
      withTiming(0, { duration: 320, easing: Easing.out(Easing.quad) }, (finished) => {
        if (finished) scheduleOnRN(onDone);
      }),
    );
  }, [leaving, layer, onDone]);

  const layerStyle = useAnimatedStyle(() => ({ opacity: layer.value }));
  const ruleStyle = useAnimatedStyle(() => ({ transform: [{ scaleX: rule.value }] }));

  // Still waiting after the drop: the logo becomes the wait mark.
  const mode = reduced ? 'still' : phase === 'drop' ? 'once' : leaving ? 'still' : 'loop';

  return (
    <Animated.View
      onLayout={onLayout}
      pointerEvents={leaving ? 'none' : 'auto'}
      style={[StyleSheet.absoluteFill, styles.screen, layerStyle]}>
      <LogoLoader size={NATIVE_LOGO} mode={mode} label="Opening Sober Spend" />
      {/* Below the logo, out of its way, so the logo never moves from the native spot. */}
      <View style={styles.below}>
        <Animated.View
          entering={FadeInDown.duration(380)
            .delay(reduced ? 0 : RIPPLE_AT)
            .easing(glide)
            .withInitialValues({ transform: [{ translateY: 8 }] })}>
          <Wordmark size={30} tracking={-1.2} color={Colors.blush} />
        </Animated.View>
        <Animated.View style={[styles.rule, ruleStyle]} />
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  screen: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: NATIVE_BACKGROUND,
    zIndex: 1000,
  },
  below: {
    position: 'absolute',
    top: '50%',
    marginTop: NATIVE_LOGO / 2 + Spacing.two,
    alignItems: 'center',
    gap: Spacing.three,
  },
  rule: { width: 56, height: 3, borderRadius: 2, backgroundColor: Colors.rule },
});
