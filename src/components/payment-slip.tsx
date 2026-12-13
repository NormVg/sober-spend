import { useEffect, useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';

import { Colors, Fonts, Radius, Spacing } from '@/constants/theme';
import type { User } from '@/domain/types';
import { useCurrency } from '@/features/settings/currency';

import { Avatar } from './avatar';
import { Text } from './text';

const NOTCH = 22;
const COIN = 18;

/**
 * Settling up as paper changing hands: a blush slip made out from one person to the other.
 * The two of them sit on top with a coin crossing the dotted line between them, the amount is
 * written on the slip itself (and edited there), and the torn-off stub shows where you stand
 * now and once it's recorded. Same paper as the Pass and the Receipt.
 */
export function PaymentSlip({
  payer,
  payee,
  me,
  amount,
  onChangeAmount,
  stub,
}: {
  payer: User;
  payee: User;
  me: string;
  amount: string;
  onChangeAmount: (value: string) => void;
  stub: { now: string; after: string };
}) {
  const currency = useCurrency();
  const label = (u: User) => (u.id === me ? 'You' : (u.name.split(' ')[0] ?? u.name));
  const date = new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
  // Written large while it fits; smaller as it grows, never cut off.
  const size = amount.length <= 5 ? 64 : amount.length <= 7 ? 52 : 42;

  return (
    <View style={styles.slip}>
      <View style={styles.top}>
        <View style={styles.eyebrowRow}>
          <Text style={styles.eyebrow}>Payment</Text>
          <Text style={styles.eyebrow}>{date}</Text>
        </View>

        <View style={styles.parties}>
          <Party user={payer} label={label(payer)} />
          <Wire />
          <Party user={payee} label={label(payee)} />
        </View>

        <Text style={styles.sentence}>
          {payer.id === me ? `You pay ${label(payee)}` : `${label(payer)} pays you`}
        </Text>

        <View style={styles.amountRow}>
          <Text style={[styles.symbol, { fontSize: size * 0.5 }]}>{currency.symbol}</Text>
          <TextInput
            value={amount}
            onChangeText={(t) => onChangeAmount(t.replace(/[^0-9.]/g, ''))}
            placeholder="0"
            placeholderTextColor="rgba(11,9,9,0.3)"
            keyboardType="decimal-pad"
            keyboardAppearance="dark"
            selectionColor={Colors.rule}
            maxLength={10}
            accessibilityLabel={`Amount in ${currency.label}`}
            style={[styles.amount, { fontSize: size, lineHeight: size * 1.12 }]}
          />
        </View>
        <View style={styles.writingLine} />
      </View>

      <View style={styles.tear}>
        <View style={[styles.notch, styles.notchLeft]} />
        <View style={styles.perforation} />
        <View style={[styles.notch, styles.notchRight]} />
      </View>

      <View style={styles.stub}>
        <View style={styles.stubSide}>
          <Text style={styles.stubLabel}>Now</Text>
          <Text style={styles.stubText}>{stub.now}</Text>
        </View>
        <Text style={styles.stubArrow}>→</Text>
        <View style={styles.stubSide}>
          <Text style={styles.stubLabel}>After</Text>
          <Text style={[styles.stubText, styles.stubAfter]}>{stub.after}</Text>
        </View>
      </View>
    </View>
  );
}

function Party({ user, label }: { user: User; label: string }) {
  return (
    <View style={styles.party}>
      <View style={styles.ring}>
        <Avatar name={user.name} image={user.image} size={52} />
      </View>
      <Text style={styles.partyName} numberOfLines={1}>
        {label}
      </Text>
    </View>
  );
}

/** The dotted line between them, with a coin gliding across it, from payer to payee. */
function Wire() {
  const reduce = useReducedMotion();
  const [width, setWidth] = useState(0);
  const x = useSharedValue(0);
  useEffect(() => {
    if (!width || reduce) return;
    x.set(0);
    x.set(
      withRepeat(
        withTiming(width - COIN, { duration: 1800, easing: Easing.bezier(0.45, 0, 0.2, 1) }),
        -1,
        false,
      ),
    );
  }, [width, reduce, x]);
  const coin = useAnimatedStyle(() => ({
    transform: [{ translateX: x.get() }],
    // fades in as it leaves one hand and out as it reaches the other
    opacity: width ? Math.min(1, x.get() / 24, (width - COIN - x.get()) / 24 + 0.15) : 1,
  }));
  return (
    <View style={styles.wire} onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
      <View style={styles.dots} />
      <Animated.View style={[styles.coin, reduce && styles.coinStill, coin]}>
        <Text style={styles.coinMark}>₹</Text>
      </Animated.View>
      <View style={styles.head} />
    </View>
  );
}

const styles = StyleSheet.create({
  slip: { backgroundColor: Colors.blush, borderRadius: Radius.lg, borderCurve: 'continuous' },
  top: { padding: Spacing.four, paddingBottom: Spacing.three },
  eyebrowRow: { flexDirection: 'row', justifyContent: 'space-between' },
  eyebrow: {
    fontFamily: Fonts.semibold,
    fontSize: 11,
    lineHeight: 14,
    letterSpacing: 1.6,
    textTransform: 'uppercase',
    color: Colors.rule,
  },
  parties: { flexDirection: 'row', alignItems: 'flex-start', marginTop: Spacing.four },
  party: { width: 72, alignItems: 'center', gap: 6 },
  ring: { borderRadius: 30, borderWidth: 2, borderColor: Colors.ink, padding: 2 },
  partyName: { fontFamily: Fonts.bold, fontSize: 15, lineHeight: 20, color: Colors.ink },
  wire: { flex: 1, height: 60, justifyContent: 'center', marginHorizontal: Spacing.one },
  dots: {
    height: 0,
    borderTopWidth: 2,
    borderStyle: 'dotted',
    borderColor: 'rgba(11,9,9,0.35)',
  },
  head: {
    position: 'absolute',
    right: -2,
    top: 30 - 5,
    width: 0,
    height: 0,
    borderTopWidth: 5,
    borderBottomWidth: 5,
    borderLeftWidth: 8,
    borderTopColor: 'transparent',
    borderBottomColor: 'transparent',
    borderLeftColor: 'rgba(11,9,9,0.35)',
  },
  coin: {
    position: 'absolute',
    left: 0,
    top: 30 - COIN / 2,
    width: COIN,
    height: COIN,
    borderRadius: COIN / 2,
    backgroundColor: Colors.ink,
    alignItems: 'center',
    justifyContent: 'center',
  },
  coinStill: { left: '50%', marginLeft: -COIN / 2 },
  coinMark: { fontFamily: Fonts.bold, fontSize: 11, lineHeight: 13, color: Colors.blush },
  sentence: {
    marginTop: Spacing.four,
    fontFamily: Fonts.semibold,
    fontSize: 13,
    lineHeight: 18,
    letterSpacing: 1.2,
    textTransform: 'uppercase',
    color: 'rgba(11,9,9,0.55)',
  },
  amountRow: { flexDirection: 'row', alignItems: 'baseline', marginTop: Spacing.one },
  symbol: { fontFamily: Fonts.bold, color: 'rgba(11,9,9,0.55)', marginRight: 6 },
  amount: {
    flex: 1,
    fontFamily: Fonts.heavy,
    letterSpacing: -1.5,
    color: Colors.ink,
    fontVariant: ['tabular-nums'],
    padding: 0,
  },
  writingLine: { height: 2, borderRadius: 1, backgroundColor: 'rgba(11,9,9,0.14)', marginTop: 2 },
  tear: { height: NOTCH, flexDirection: 'row', alignItems: 'center' },
  notch: { width: NOTCH, height: NOTCH, borderRadius: NOTCH / 2, backgroundColor: Colors.ink },
  notchLeft: { marginLeft: -NOTCH / 2 },
  notchRight: { marginRight: -NOTCH / 2 },
  perforation: {
    flex: 1,
    height: 0,
    borderTopWidth: 2,
    borderStyle: 'dashed',
    borderColor: Colors.rule,
    marginHorizontal: Spacing.two,
  },
  stub: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.three,
    paddingHorizontal: Spacing.four,
    paddingTop: Spacing.three,
    paddingBottom: Spacing.four,
  },
  stubSide: { flex: 1, gap: 2 },
  stubLabel: {
    fontFamily: Fonts.semibold,
    fontSize: 11,
    lineHeight: 14,
    letterSpacing: 1.6,
    textTransform: 'uppercase',
    color: Colors.rule,
  },
  stubText: { fontFamily: Fonts.semibold, fontSize: 15, lineHeight: 20, color: Colors.ink },
  stubAfter: { fontFamily: Fonts.heavy },
  stubArrow: { fontFamily: Fonts.bold, fontSize: 18, color: 'rgba(11,9,9,0.4)', paddingTop: 16 },
});
