import { useEffect, useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';

import { Avatar } from '@/components/avatar';
import { LogoLoader } from '@/components/logo-loader';
import { Numeral } from '@/components/numeral';
import { Perforation, Receipt } from '@/components/receipt';
import { Text } from '@/components/text';
import { Colors, Fonts, Radius, Spacing } from '@/constants/theme';
import { CATEGORY_META } from '@/features/ledger/categories';

/** How long each scene holds before the next one plays. */
const SCENE_MS = 4200;

const SCENES = [
  {
    title: 'Know your month',
    line: 'Every rupee you spend, by kind, against your budget.',
    Art: MonthScene,
  },
  {
    title: 'Split without the maths',
    line: 'Share a bill and get one balance per friend, across every trip and flat.',
    Art: SplitScene,
  },
  {
    title: 'Just ask',
    line: 'Ask Claude or ChatGPT “who owes me?” and get the answer from your real numbers.',
    Art: AskScene,
  },
] as const;

/**
 * The welcome, shown rather than told: three short scenes that play by themselves (your
 * month, a split, an answer from your AI), each built from the app's own pieces. Tap a dot
 * to jump; with reduced motion the scenes still change, without the movement inside them.
 */
export function WelcomeStory() {
  const [scene, setScene] = useState(0);
  useEffect(() => {
    const id = setTimeout(() => setScene((s) => (s + 1) % SCENES.length), SCENE_MS);
    return () => clearTimeout(id);
  }, [scene]);
  const { title, line, Art } = SCENES[scene];
  // Each scene fades in on its own clock (a keyed entering animation didn't replay here).
  const reduced = useReducedMotion();
  const clock = useSharedValue(SCENE_MS);
  useEffect(() => {
    clock.set(reduced ? SCENE_MS : 0);
    if (!reduced) clock.set(withTiming(SCENE_MS, { duration: SCENE_MS, easing: Easing.linear }));
  }, [scene, clock, reduced]);
  const fade = useAnimatedStyle(() => ({ opacity: between(clock.value, 0, 320) }));

  return (
    <View style={styles.story}>
      <Animated.View key={scene} style={[styles.scene, fade]}>
        <View style={styles.art}>
          <Art clock={clock} />
        </View>
        <Text variant="heading" style={styles.title}>
          {title}
        </Text>
        <Text variant="body" color="muted" style={styles.line}>
          {line}
        </Text>
      </Animated.View>
      <View style={styles.dots}>
        {SCENES.map((s, i) => (
          <Pressable
            key={s.title}
            onPress={() => setScene(i)}
            hitSlop={12}
            accessibilityRole="button"
            accessibilityLabel={`${s.title}, ${i + 1} of ${SCENES.length}`}
            accessibilityState={{ selected: i === scene }}>
            <View style={[styles.dot, i === scene && styles.dotOn]} />
          </Pressable>
        ))}
      </View>
    </View>
  );
}

/** 0 → 1 as the clock moves from `start` over `duration` ms, eased out. */
function between(ms: number, start: number, duration: number) {
  'worklet';
  const x = Math.min(1, Math.max(0, (ms - start) / duration));
  return 1 - Math.pow(1 - x, 5);
}

/** A piece that rises into place when the scene's clock reaches `at`. */
function Rise({
  clock,
  at,
  style,
  children,
}: {
  clock: SharedValue<number>;
  at: number;
  style?: object;
  children: ReactNode;
}) {
  const a = useAnimatedStyle(() => {
    const p = between(clock.value, at, 320);
    return { opacity: p, transform: [{ translateY: 8 * (1 - p) }] };
  });
  return <Animated.View style={[style, a]}>{children}</Animated.View>;
}

/** "December so far": the amount counts up and the bar fills by kind, under the budget. */
function MonthScene({ clock }: { clock: SharedValue<number> }) {
  const kinds = [
    { k: CATEGORY_META.food, f: 0.34 },
    { k: CATEGORY_META.travel, f: 0.22 },
    { k: CATEGORY_META.bills, f: 0.12 },
    { k: CATEGORY_META.fun, f: 0.08 },
  ];
  return (
    <View style={styles.card}>
      <Text variant="label">December so far</Text>
      <Numeral minor={1824000} size="large" color="blush" symbol />
      <View style={styles.bar}>
        {kinds.map((x, i) => (
          <Grow key={x.k.label} clock={clock} fraction={x.f} color={x.k.color} at={300 + i * 160} />
        ))}
        <View style={[styles.tick, { left: '62%' }]} />
      </View>
      <View style={styles.legend}>
        {kinds.slice(0, 3).map((x) => (
          <Text key={x.k.label} variant="meta">
            <Text variant="meta" style={{ color: x.k.color }}>
              ●
            </Text>{' '}
            {x.k.label}
          </Text>
        ))}
        <Text variant="meta" color="owed">
          ₹6,760 left
        </Text>
      </View>
    </View>
  );
}

function Grow({
  clock,
  fraction,
  color,
  at,
}: {
  clock: SharedValue<number>;
  fraction: number;
  color: string;
  at: number;
}) {
  const style = useAnimatedStyle(() => ({ flex: fraction * between(clock.value, at, 560) }));
  return <Animated.View style={[styles.segment, { backgroundColor: color }, style]} />;
}

/** A dinner on a trip, and the three shares it becomes. */
function SplitScene({ clock }: { clock: SharedValue<number> }) {
  const people = [
    { name: 'You', note: 'paid' },
    { name: 'Aman', note: 'owes you' },
    { name: 'Riya', note: 'owes you' },
  ];
  return (
    <View style={styles.splitWrap}>
      <Receipt>
        <View style={styles.slip}>
          <Text variant="label" style={{ color: CATEGORY_META.food.color }}>
            Food · Goa trip
          </Text>
          <Text style={styles.what}>Dinner at the shack</Text>
          <Perforation />
          <View style={styles.total}>
            <Text variant="meta">Split 3 ways</Text>
            <Numeral minor={360000} size="medium" color="blush" symbol />
          </View>
        </View>
      </Receipt>
      <View style={styles.shares}>
        {people.map((p, i) => (
          <Rise key={p.name} clock={clock} at={500 + i * 180} style={styles.share}>
            <Avatar name={p.name} size={30} />
            <View>
              <Numeral minor={120000} size="small" color={i === 0 ? 'text' : 'owed'} />
              <Text variant="meta">{p.note}</Text>
            </View>
          </Rise>
        ))}
      </View>
    </View>
  );
}

/** Your question, the logo thinking for a beat, then the answer. */
function AskScene({ clock }: { clock: SharedValue<number> }) {
  const reduced = useReducedMotion();
  const [answered, setAnswered] = useState(reduced);
  useEffect(() => {
    if (answered) return;
    const id = setTimeout(() => setAnswered(true), 1500);
    return () => clearTimeout(id);
  }, [answered]);
  return (
    <View style={styles.card}>
      <Rise clock={clock} at={150} style={styles.asked}>
        <Text style={styles.askedText}>Who owes me?</Text>
      </Rise>
      <View style={styles.answerRow}>
        {answered ? (
          <Rise clock={clock} at={1500} style={styles.answer}>
            <Text>
              Aman owes you <Text color="owed">₹1,200</Text> and Riya{' '}
              <Text color="owed">₹1,200</Text>. Want me to write them a reminder?
            </Text>
          </Rise>
        ) : (
          <LogoLoader size={36} label="Thinking" />
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  story: { flex: 1, justifyContent: 'center', gap: Spacing.four },
  scene: { gap: Spacing.two },
  art: { height: 270, justifyContent: 'center', marginBottom: Spacing.three },
  title: { fontSize: 26, lineHeight: 32 },
  line: { maxWidth: 340 },
  dots: { flexDirection: 'row', gap: Spacing.two },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: Colors.faint },
  dotOn: { width: 24, backgroundColor: Colors.blush },
  card: {
    padding: Spacing.four,
    gap: Spacing.three,
    borderRadius: Radius.lg,
    borderCurve: 'continuous',
    backgroundColor: Colors.surface,
  },
  bar: {
    height: 12,
    flexDirection: 'row',
    gap: 2,
    borderRadius: 6,
    overflow: 'visible',
    backgroundColor: Colors.ruleTrack,
  },
  segment: { height: 12, borderRadius: 6 },
  tick: {
    position: 'absolute',
    top: -4,
    width: 2,
    height: 20,
    marginLeft: -1,
    backgroundColor: Colors.text,
  },
  legend: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.three },
  splitWrap: { gap: Spacing.three },
  slip: { padding: Spacing.three, gap: Spacing.one },
  what: { fontFamily: Fonts.heavy, fontSize: 22, letterSpacing: -0.5, color: Colors.text },
  total: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    paddingTop: Spacing.two,
  },
  shares: { flexDirection: 'row', gap: Spacing.two },
  share: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    padding: Spacing.two,
    borderRadius: Radius.md,
    borderCurve: 'continuous',
    backgroundColor: Colors.surface,
  },
  asked: {
    alignSelf: 'flex-end',
    backgroundColor: Colors.blush,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    borderRadius: Radius.lg,
    borderCurve: 'continuous',
  },
  askedText: { color: Colors.onBlush, fontFamily: Fonts.semibold },
  answerRow: { minHeight: 64, justifyContent: 'center' },
  answer: {
    alignSelf: 'flex-start',
    maxWidth: '92%',
    backgroundColor: Colors.surfaceHigh,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    borderRadius: Radius.lg,
    borderCurve: 'continuous',
  },
});
