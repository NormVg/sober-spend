/**
 * The success screen: for the few moments that deserve more than a toast. Everything else gets
 * the toast with its drawn tick.
 *
 * It is one quiet sequence, never a party: the mark plays (the logo's coin drops into the chai
 * once, or two people meet), the raspberry rule draws under it, the headline and its line rise
 * in, then the actions. A relief haptic lands with the coin. No confetti, no bounce.
 *
 *   paid       back from the UPI app: what was recorded, and "Didn't go through? Delete it",
 *              because no UPI app reports back and deleting is the correction
 *   settled    a balance reached zero
 *   connected  a friend was added
 *   joined     you're in a group now
 *   group      you made a group: you, and empty seats for the friends to come
 *
 * `confetti` is for milestones only (settled up with everyone, a month under budget, the first
 * friend): it bursts from the mark as it lands, with the brighter "celebrate" sound.
 */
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

import { Colors, RuleWeight, Spacing } from '@/constants/theme';
import { feel } from '@/lib/feel';
import { play } from '@/lib/sound';

import { Button } from './button';
import { Confetti } from './confetti';
import { LogoLoader } from './logo-loader';
import { GroupSeats, MeetAvatars } from './micro';
import { nativeOnly } from './motion';
import { Text } from './text';

const glide = Easing.bezier(0.22, 1, 0.36, 1);

/** When the coin meets the tea in the logo's one drop (see RIPPLE_AT). */
const COIN_LANDS = 520;

const rise = (delay: number) =>
  nativeOnly(
    FadeInDown.duration(320)
      .delay(delay)
      .easing(glide)
      .withInitialValues({ transform: [{ translateY: 10 }] }),
  );

export type SuccessMark =
  | { kind: 'coin' }
  | {
      kind: 'people';
      a: { name: string; image?: string | null };
      b: { name: string; image?: string | null };
    }
  | { kind: 'group'; members: { name: string; image?: string | null }[] };

export function Success({
  mark,
  title,
  line,
  primary,
  secondary,
  playKey = 0,
  confetti = false,
}: {
  mark: SuccessMark;
  title: string;
  line?: string;
  primary: { label: string; onPress: () => void };
  secondary?: { label: string; onPress: () => void; danger?: boolean };
  playKey?: number;
  confetti?: boolean;
}) {
  const reduced = useReducedMotion();
  const rule = useSharedValue(0);

  useEffect(() => {
    rule.set(0);
    rule.set(withDelay(reduced ? 0 : 620, withTiming(1, { duration: 520, easing: glide })));
    // The coin sound's plop is timed to the logo's drop, so both start together.
    if (mark.kind === 'coin') play('coin');
    const lands = mark.kind === 'coin' ? COIN_LANDS : 560;
    const id = setTimeout(() => {
      if (mark.kind === 'coin') feel.relief();
      else feel.done();
      if (confetti) play('celebrate');
      else if (mark.kind !== 'coin') play('connect');
    }, lands);
    return () => clearTimeout(id);
  }, [playKey, reduced, rule, mark.kind, confetti]);

  // Where the mark's centre is, for the confetti to burst from.
  const [markY, setMarkY] = useState<number | null>(null);

  const ruleStyle = useAnimatedStyle(() => ({ transform: [{ scaleX: rule.value }] }));

  return (
    <View style={styles.screen} key={playKey}>
      <View style={styles.middle}>
        <View
          style={styles.mark}
          onLayout={(e) =>
            setMarkY(Spacing.four + e.nativeEvent.layout.y + e.nativeEvent.layout.height / 2)
          }>
          {mark.kind === 'coin' ? (
            <LogoLoader size={132} mode="once" playKey={playKey} label={title} />
          ) : mark.kind === 'people' ? (
            <MeetAvatars a={mark.a} b={mark.b} size={64} playKey={playKey} />
          ) : (
            <GroupSeats members={mark.members} playKey={playKey} />
          )}
        </View>
        <Animated.View style={[styles.rule, ruleStyle]} />
        <Animated.View entering={rise(760)} style={styles.words}>
          <Text variant="title" style={styles.center} accessibilityRole="header">
            {title}
          </Text>
          {line ? (
            <Text variant="body" color="muted" style={styles.center}>
              {line}
            </Text>
          ) : null}
        </Animated.View>
      </View>
      <Animated.View entering={rise(980)} style={styles.actions}>
        <Button label={primary.label} onPress={primary.onPress} />
        {secondary ? (
          <Button
            label={secondary.label}
            onPress={secondary.onPress}
            variant={secondary.danger ? 'dangerGhost' : 'ghost'}
          />
        ) : null}
      </Animated.View>
      {confetti && markY !== null ? (
        <Confetti playKey={playKey} y={markY} delay={mark.kind === 'coin' ? COIN_LANDS : 560} />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: Colors.ink,
    padding: Spacing.four,
    paddingBottom: Spacing.five,
  },
  middle: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: Spacing.four },
  mark: { height: 140, alignItems: 'center', justifyContent: 'center' },
  rule: { width: 72, height: RuleWeight, borderRadius: 2, backgroundColor: Colors.rule },
  words: { alignItems: 'center', gap: Spacing.two, maxWidth: 320 },
  center: { textAlign: 'center' },
  actions: { gap: Spacing.two },
});
