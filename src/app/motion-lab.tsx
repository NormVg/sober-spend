/**
 * Motion lab (development only): every micro-interaction on one page, each replaying on its
 * own, with the feeling it's for and where it will go. Not reachable in release builds.
 */
import { Redirect, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  FadeOut,
  LinearTransition,
  useSharedValue,
  withSequence,
  withTiming,
} from 'react-native-reanimated';

import { CategoryMark } from '@/components/category-mark';
import { LogoLoader } from '@/components/logo-loader';
import {
  DrawnCheck,
  MeetAvatars,
  PulseOnce,
  RiseDigits,
  ScanLock,
  SweepFill,
  SwapIcon,
  hintIn,
  useNudge,
} from '@/components/micro';
import { Numeral } from '@/components/numeral';
import { Loading } from '@/components/screen';
import { SheetHeader } from '@/components/sheet-header';
import { Success } from '@/components/success';
import { Text } from '@/components/text';
import { Colors, Fonts, Radius, Spacing } from '@/constants/theme';
import { CATEGORY_META, tint } from '@/features/ledger/categories';

/** A counter that ticks every `ms`, so each demo replays by itself. */
function useBeat(ms: number) {
  const [n, setN] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setN((x) => x + 1), ms);
    return () => clearInterval(id);
  }, [ms]);
  return n;
}

function Card({
  moment,
  feels,
  where,
  children,
}: {
  moment: string;
  feels: string;
  where: string;
  children: React.ReactNode;
}) {
  return (
    <View style={styles.card}>
      <View style={styles.stage}>{children}</View>
      <View style={styles.words}>
        <Text variant="bodyStrong">{moment}</Text>
        <Text variant="meta" color="blush" accessibilityHint={where}>
          {feels}
        </Text>
      </View>
    </View>
  );
}

function Saved() {
  const beat = useBeat(2600);
  return (
    <Card
      moment="Saved"
      feels="satisfaction"
      where="toast after adding, editing, settling; success haptic">
      <View key={beat} style={styles.toast}>
        <View style={styles.tick}>
          <DrawnCheck size={14} playKey={beat} delay={180} />
        </View>
        <Text style={styles.toastText}>Expense added</Text>
      </View>
    </Card>
  );
}

function Settled() {
  const beat = useBeat(3600);
  const settled = beat % 2 === 1;
  return (
    <Card
      moment="Settled up"
      feels="relief"
      where="settle sheet and person page when a balance hits zero; logo drops its coin once">
      <View style={styles.settledRow}>
        <LogoLoader size={48} mode={settled ? 'once' : 'still'} playKey={beat} />
        <View style={styles.settledWords}>
          <Numeral
            minor={settled ? 0 : 120000}
            size="small"
            animate
            color={settled ? 'settled' : 'owe'}
            symbol
          />
          <Text variant="meta" color={settled ? 'muted' : 'owe'}>
            {settled ? 'Settled up' : 'You owe Piyush'}
          </Text>
        </View>
      </View>
    </Card>
  );
}

function Pull() {
  const beat = useBeat(3200);
  const lift = useSharedValue(0);
  const [loadingBeat, setLoadingBeat] = useState(-1);
  const loading = loadingBeat === beat;
  useEffect(() => {
    lift.set(
      withSequence(
        withTiming(0, { duration: 0 }),
        withTiming(1, { duration: 900, easing: Easing.out(Easing.quad) }),
      ),
    );
    const id = setTimeout(() => {
      lift.set(0);
      setLoadingBeat(beat);
    }, 1000);
    return () => clearTimeout(id);
  }, [beat, lift]);
  return (
    <Card
      moment="Pull to refresh"
      feels="in control"
      where="every list: the coin rises as you pull, drops while it reloads">
      <LogoLoader size={52} mode={loading ? 'loop' : 'still'} lift={lift} />
    </Card>
  );
}

function Handoff() {
  return (
    <Card
      moment="Opening your UPI app"
      feels="anticipation"
      where="the moment between saving and Google Pay / PhonePe opening">
      <View style={styles.handoff}>
        <LogoLoader size={44} label="Opening Google Pay" />
        <Text variant="bodyStrong">Opening Google Pay…</Text>
      </View>
    </Card>
  );
}

function Friend() {
  const beat = useBeat(2800);
  return (
    <Card
      moment="Friend added"
      feels="warmth"
      where="after scanning a friend's code; success haptic">
      <MeetAvatars a={{ name: 'Vishnu Gupta' }} b={{ name: 'Piyush' }} size={40} playKey={beat} />
    </Card>
  );
}

function Scan() {
  const beat = useBeat(1600);
  return (
    <Card
      moment="Code recognised"
      feels="got it"
      where="scanner: corners close in on the QR, select haptic, then the form opens">
      <ScanLock locked={beat % 2 === 1} size={120} />
    </Card>
  );
}

function Copied() {
  const beat = useBeat(1800);
  const on = beat % 2 === 1;
  return (
    <Card moment="Copied" feels="a small yes" where="copy your code, UPI ID, connector address">
      <View style={styles.copyRow}>
        <SwapIcon from="copy" to="check" swapped={on} />
        <Text variant="bodyStrong">{on ? 'Copied' : 'U-D24N97'}</Text>
      </View>
    </Card>
  );
}

const TYPED = ['', '4', '45', '450', '4,50', '4,500'];
function Amount() {
  const beat = useBeat(520);
  const text = TYPED[beat % TYPED.length] || ' ';
  return (
    <Card
      moment="Typing an amount"
      feels="building"
      where="the big amount in Add expense and Settle up">
      <View style={styles.amount}>
        <Text style={styles.rupee}>₹</Text>
        <RiseDigits text={text} style={styles.digits} />
      </View>
    </Card>
  );
}

function Guessed() {
  const beat = useBeat(2800);
  const food = CATEGORY_META.food;
  return (
    <Card moment="Kind set from the QR" feels="it knew" where="Add expense after scanning a shop">
      <View style={styles.guess}>
        <View key={beat} style={[styles.chip, { backgroundColor: Colors.surface }]}>
          <SweepFill color={tint(food.color, 0.22)} playKey={beat} />
          <CategoryMark category="food" />
          <Text style={[styles.chipText, { color: food.color }]}>Food</Text>
        </View>
        <Animated.View key={`h${beat}`} entering={hintIn(560)}>
          <Text variant="meta" color="faint">
            Set from the payment code
          </Text>
        </Animated.View>
      </View>
    </Card>
  );
}

function NotQuite() {
  const beat = useBeat(2400);
  const [style, nudge] = useNudge();
  const on = beat % 2 === 1;
  useEffect(() => {
    if (on) nudge();
  }, [on, beat]); // eslint-disable-line react-hooks/exhaustive-deps -- replay on each beat
  return (
    <Card
      moment="Not quite"
      feels="gentle, never punishing"
      where="invalid UPI ID, empty amount, shares not adding up">
      <View style={styles.guess}>
        <Animated.View style={[styles.field, on && styles.fieldBad, style]}>
          <Text variant="body">vishnu@</Text>
        </Animated.View>
        <Text variant="meta" color={on ? 'owe' : 'faint'}>
          {on ? 'A UPI ID looks like name@bank.' : 'UPI ID'}
        </Text>
      </View>
    </Card>
  );
}

const ROWS = ['Chai', 'Dinner at Bistro', 'Cab home'];
function Deleted() {
  const beat = useBeat(2200);
  const rows = beat % 2 === 1 ? ROWS.filter((r) => r !== 'Dinner at Bistro') : ROWS;
  return (
    <Card
      moment="Deleted"
      feels="final, calm"
      where="expense, friend, group: the row leaves, the list closes up; firm haptic">
      <View style={styles.rows}>
        {rows.map((r) => (
          <Animated.View
            key={r}
            exiting={FadeOut.duration(160)}
            layout={LinearTransition.duration(240).easing(Easing.bezier(0.22, 1, 0.36, 1))}
            style={styles.miniRow}>
            <Text variant="body">{r}</Text>
          </Animated.View>
        ))}
      </View>
    </Card>
  );
}

function OverBudget() {
  const beat = useBeat(3000);
  return (
    <Card
      moment="Over budget"
      feels="noticed, not alarmed"
      where="Home's month bar: the marker breathes once on first view">
      <View style={styles.bar}>
        <View style={[styles.fill, { flex: 7, backgroundColor: CATEGORY_META.food.color }]} />
        <View style={[styles.fill, { flex: 3, backgroundColor: CATEGORY_META.other.color }]} />
        <View style={styles.markerAt}>
          <PulseOnce playKey={beat}>
            <View style={styles.marker} />
          </PulseOnce>
        </View>
      </View>
    </Card>
  );
}

const SUCCESSES = [
  {
    mark: { kind: 'coin' as const },
    title: '₹450 to Chai Point',
    line: 'Recorded as Food, just you. Paid with Google Pay.',
    primary: 'Done',
    secondary: { label: 'Didn’t go through? Delete it', danger: true },
  },
  {
    mark: { kind: 'coin' as const },
    title: 'Settled up with Piyush',
    line: 'You paid ₹1,200. Nothing left between you.',
    primary: 'Done',
  },
  {
    mark: { kind: 'coin' as const },
    title: 'Settled up with everyone',
    line: 'Nobody owes anybody. First time since October.',
    primary: 'Done',
    confetti: true,
  },
  {
    mark: { kind: 'group' as const, members: [{ name: 'Vishnu Gupta' }] },
    title: 'Goa trip is ready',
    line: 'Share its code and friends join by scanning it.',
    primary: 'Share the group code',
    secondary: { label: 'Add an expense' },
  },
  {
    mark: { kind: 'people' as const, a: { name: 'Vishnu Gupta' }, b: { name: 'Piyush' } },
    title: 'You and Piyush are connected',
    line: 'Split anything with them now. Your balance shows on People.',
    primary: 'Split a bill with Piyush',
    secondary: { label: 'Done' },
  },
];

/** A page loading, replayed: the logo for its first 600ms, then the skeleton of the rows. */
function LoadingDemo() {
  const beat = useBeat(3200);
  return (
    <View style={styles.screen}>
      <SheetHeader title="Loading" />
      <Loading key={beat} rows={7} />
    </View>
  );
}

function SuccessDemo() {
  const beat = useBeat(4200);
  const s = SUCCESSES[beat % SUCCESSES.length];
  return (
    <Success
      playKey={beat}
      mark={s.mark}
      title={s.title}
      line={s.line}
      primary={{ label: s.primary, onPress: () => {} }}
      secondary={s.secondary ? { ...s.secondary, onPress: () => {} } : undefined}
      confetti={'confetti' in s ? s.confetti : false}
    />
  );
}

export default function MotionLab() {
  const { page } = useLocalSearchParams<{ page?: string }>();
  if (!__DEV__) return <Redirect href="/" />;
  const second = page === '2';
  if (page === '3') return <SuccessDemo />;
  if (page === '4') return <LoadingDemo />;
  return (
    <View style={styles.screen}>
      <SheetHeader title={second ? 'Motion lab 2/2' : 'Motion lab 1/2'} />
      <ScrollView contentContainerStyle={styles.list}>
        {second ? (
          <>
            <Copied />
            <Amount />
            <Guessed />
            <NotQuite />
            <Deleted />
            <OverBudget />
          </>
        ) : (
          <>
            <Saved />
            <Settled />
            <Pull />
            <Handoff />
            <Friend />
            <Scan />
          </>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.ink },
  list: {
    padding: Spacing.three,
    gap: Spacing.two,
    paddingBottom: 80,
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  card: {
    width: '48.8%',
    borderRadius: Radius.lg,
    borderCurve: 'continuous',
    backgroundColor: Colors.surface,
    overflow: 'hidden',
  },
  stage: {
    height: 170,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.ink,
    margin: 6,
    borderRadius: Radius.lg - 6,
  },
  words: { padding: Spacing.three, paddingTop: Spacing.two, gap: 2 },
  toast: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    backgroundColor: Colors.blush,
    borderRadius: Radius.pill,
    paddingVertical: 10,
    paddingLeft: 10,
    paddingRight: Spacing.three,
  },
  tick: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: Colors.ink,
    alignItems: 'center',
    justifyContent: 'center',
  },
  toastText: { fontFamily: Fonts.bold, fontSize: 13, color: Colors.onBlush },
  settledRow: { alignItems: 'center', gap: Spacing.two },
  settledWords: { gap: 0, alignItems: 'center' },
  handoff: { alignItems: 'center', gap: Spacing.two },
  copyRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  amount: { flexDirection: 'row', alignItems: 'flex-end', gap: 6, height: 70 },
  rupee: { fontFamily: Fonts.bold, fontSize: 28, color: Colors.muted, marginBottom: 8 },
  digits: { fontFamily: Fonts.bold, fontSize: 44, color: Colors.text, letterSpacing: -2 },
  guess: { alignItems: 'center', gap: Spacing.two },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: Spacing.three,
    height: 40,
    borderRadius: Radius.pill,
    overflow: 'hidden',
  },
  chipText: { fontFamily: Fonts.semibold, fontSize: 15 },
  field: {
    width: 150,
    paddingHorizontal: Spacing.three,
    height: 46,
    justifyContent: 'center',
    borderRadius: Radius.md,
    borderCurve: 'continuous',
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  fieldBad: { borderColor: Colors.owe },
  rows: { width: 150 },
  miniRow: {
    height: 38,
    justifyContent: 'center',
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: Colors.faint,
  },
  bar: { width: 150, height: 8, flexDirection: 'row', gap: 2 },
  fill: { borderRadius: 4 },
  markerAt: { position: 'absolute', left: '72%', top: -5 },
  marker: { width: 3, height: 18, borderRadius: 2, backgroundColor: Colors.owe },
});
