import { useState } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import { showError } from '@/components/dialog';
import { Button } from '@/components/button';
import { Avatar } from '@/components/avatar';
import { Icon } from '@/components/icon';
import { riseIn } from '@/components/motion';
import { Numeral } from '@/components/numeral';
import { LeaderLine, Perforation, Receipt } from '@/components/receipt';
import { Text } from '@/components/text';
import { Logo } from '@/components/logo';
import { LogoLoader } from '@/components/logo-loader';
import { Wordmark } from '@/components/top-bar';
import { Colors, Fonts, Spacing } from '@/constants/theme';
import { CATEGORY_META } from '@/features/ledger/categories';
import { signInWithGoogle } from '@/features/session/actions';
import { useCurrency } from '@/features/settings/currency';
import { formatMoney } from '@/lib/money';

export default function SignInScreen() {
  const [busy, setBusy] = useState(false);

  const continueWithGoogle = async () => {
    setBusy(true);
    try {
      await signInWithGoogle();
      // Web: the page is now leaving for Google, so stay busy until it's gone.
      // Phone: on success this screen unmounts; on cancel the button comes back.
      if (Platform.OS !== 'web') setBusy(false);
    } catch (e) {
      setBusy(false);
      showError(
        'Couldn’t sign in',
        e instanceof Error ? e.message : 'Check your connection and try again.',
      );
    }
  };

  return (
    <SafeAreaView style={styles.screen}>
      <View style={styles.fill}>
        <Showcase />

        <View style={styles.bottom}>
          <View style={styles.brand}>
            <Wordmark size={40} tracking={-1.6} color={Colors.blush} />
            {/* While Google opens, the mark is the loader: the coin drops in until it's back. */}
            {busy ? <LogoLoader size={44} label="Opening Google" /> : <Logo size={44} />}
          </View>
          <Text variant="meta" style={styles.tagline}>
            Track your spending. Split it with friends.
          </Text>
          <Button
            label="Continue with Google"
            icon="google"
            onPress={continueWithGoogle}
            loading={busy}
            loadingLabel="Opening Google…"
          />
          <Text variant="meta" style={styles.note}>
            Friends see your name and photo, never your email.
          </Text>
        </View>
      </View>
    </SafeAreaView>
  );
}

const FOOD = CATEGORY_META.food;
const TRAVEL = CATEGORY_META.travel;
const PEOPLE = [
  { name: 'You', note: 'paid the bill', share: 120000 },
  { name: 'Aman', note: 'owes you', share: 120000 },
  { name: 'Riya', note: 'owes you', share: 120000 },
];

/**
 * What the app does, shown rather than told: one dinner on a trip, split three ways, on the
 * same paper the app uses for every expense — and the one line that matters underneath.
 */
function Showcase() {
  const currency = useCurrency();
  return (
    <View
      style={styles.showcase}
      accessible
      accessibilityLabel="Example: dinner on a Goa trip, 3,600 split three ways. Aman and Riya owe you 2,400.">
      <Animated.View entering={riseIn(0)}>
        <View style={styles.backSlip}>
          <Receipt>
            <View style={styles.kind}>
              <Icon name={TRAVEL.icon} size={14} color={TRAVEL.color} />
              <Text variant="label" style={{ color: TRAVEL.color }}>
                {TRAVEL.label}
              </Text>
            </View>
            <Text style={styles.backWhat}>Cab to the airport</Text>
            <Numeral minor={84000} size="small" color="muted" symbol />
          </Receipt>
        </View>
      </Animated.View>

      <Animated.View entering={riseIn(110)} style={styles.frontWrap}>
        <View style={styles.frontSlip}>
          <Receipt color={Colors.surfaceHigh}>
            <View style={styles.kind}>
              <Icon name={FOOD.icon} size={14} color={FOOD.color} />
              <Text variant="label" style={{ color: FOOD.color }}>
                {FOOD.label}
              </Text>
              <Text variant="label" color="faint">
                ·
              </Text>
              <Text variant="label">Goa trip</Text>
            </View>
            <Text style={styles.what}>Dinner at the shack</Text>
            <Perforation />
            <View style={styles.lines}>
              {PEOPLE.map((p) => (
                <LeaderLine
                  key={p.name}
                  left={
                    <View style={styles.who}>
                      <Avatar name={p.name} size={24} />
                      <Text variant="bodyStrong">{p.name}</Text>
                    </View>
                  }
                  right={<Numeral minor={p.share} size="small" />}
                />
              ))}
            </View>
            <Perforation />
            <View style={styles.total}>
              <View>
                <Text variant="label">Total</Text>
                <Text variant="meta">split 3 ways</Text>
              </View>
              <Numeral minor={360000} size="medium" color="blush" symbol animate />
            </View>
          </Receipt>
        </View>
      </Animated.View>

      <Animated.View entering={riseIn(300)} style={styles.outcome}>
        <View style={styles.outcomeDot} />
        <Text variant="bodyStrong" color="muted">
          Aman and Riya owe you{' '}
          <Text variant="bodyStrong" color="owed">
            {formatMoney(240000, currency.code)}
          </Text>
        </Text>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.ink },
  fill: { flex: 1 },
  showcase: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: Spacing.five,
    paddingTop: Spacing.three,
    overflow: 'hidden',
  },
  /** The trip's earlier slip, tucked behind: only its header shows. */
  backSlip: {
    marginLeft: Spacing.five,
    marginRight: -Spacing.two,
    opacity: 0.6,
    transform: [{ rotate: '4deg' }],
  },
  frontWrap: { marginTop: -62 },
  frontSlip: { transform: [{ rotate: '-2deg' }] },
  kind: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: Spacing.one },
  backWhat: {
    fontFamily: Fonts.heavy,
    fontSize: 20,
    letterSpacing: -0.5,
    color: Colors.muted,
    marginBottom: Spacing.three,
  },
  what: {
    fontFamily: Fonts.heavy,
    fontSize: 26,
    lineHeight: 30,
    letterSpacing: -0.8,
    color: Colors.text,
  },
  lines: { gap: Spacing.two },
  who: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  total: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between' },
  outcome: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    marginTop: Spacing.four,
    paddingHorizontal: Spacing.one,
  },
  outcomeDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: Colors.owed },
  bottom: { padding: Spacing.four, gap: Spacing.three },
  brand: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  tagline: { fontSize: 17, lineHeight: 24, marginBottom: Spacing.three },
  note: { textAlign: 'center', fontSize: 12 },
});
