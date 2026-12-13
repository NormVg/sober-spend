import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Alert, ScrollView, StyleSheet, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';

import { useLedger, useSettleUp } from '@/api';
import { AmountInput } from '@/components/amount-input';
import { Avatar } from '@/components/avatar';
import { Button } from '@/components/button';
import { Chip } from '@/components/chip';
import { Icon } from '@/components/icon';
import { nativeOnly } from '@/components/motion';
import { ErrorState, Loading } from '@/components/screen';
import { Segmented } from '@/components/segmented';
import { SheetHeader } from '@/components/sheet-header';
import { StickyFooter } from '@/components/sticky-footer';
import { showToast } from '@/components/toast';
import { Text } from '@/components/text';
import { Colors, Fonts, Radius, Spacing, type ColorName } from '@/constants/theme';
import { balanceAfterSettlement, pairBalance } from '@/domain/balances';
import type { Ledger, User } from '@/domain/types';
import { firstName } from '@/domain/views';
import { useCurrency } from '@/features/settings/currency';
import { formatMoney, parseMinor } from '@/lib/money';

type Direction = 'i_paid' | 'they_paid';

export default function SettleScreen() {
  const { friendId } = useLocalSearchParams<{ friendId: string }>();
  const { data: ledger, error, isPending, refetch } = useLedger();
  const friend = ledger?.users[friendId];

  return (
    <View style={styles.sheet}>
      <SheetHeader title="Settle up" />
      {isPending ? (
        <Loading />
      ) : error ? (
        <ErrorState error={error} onRetry={() => void refetch()} />
      ) : friend ? (
        <SettleForm ledger={ledger} friend={friend} />
      ) : (
        <Text style={styles.missing}>This person isn’t in your tab.</Text>
      )}
    </View>
  );
}

/**
 * Records money that changed hands outside the app (cash, UPI, a bank transfer), as three plain
 * questions: where you stand, who paid, and how much. The result is one line under the amount.
 */
function SettleForm({ ledger, friend }: { ledger: Ledger; friend: User }) {
  const settle = useSettleUp();
  const currency = useCurrency();
  const money = (minor: number) => formatMoney(minor, currency.code);
  const name = firstName(friend, ledger.me.id);
  const balance = pairBalance(
    ledger.me.id,
    friend.id,
    ledger.expenses,
    ledger.settlements,
  ).totalMinor;

  // Start with the payment that settles you up: whoever owes pays the whole amount.
  const clearing: Direction = balance > 0 ? 'they_paid' : 'i_paid';
  const owedNow = Math.abs(balance);
  const [direction, setDirection] = useState<Direction>(clearing);
  const [amount, setAmount] = useState(balance === 0 ? '' : String(owedNow / 100));
  const amountMinor = parseMinor(amount) ?? 0;
  const after = balanceAfterSettlement(balance, amountMinor, direction);
  const isFull = direction === clearing && amountMinor === owedNow;

  const save = () => {
    if (!amountMinor) return;
    settle.mutate(
      { withUserId: friend.id, amountMinor, direction },
      {
        onSuccess: () => {
          router.back();
          showToast(
            direction === 'i_paid'
              ? `Recorded: you paid ${name} ${money(amountMinor)}`
              : `Recorded: ${name} paid you ${money(amountMinor)}`,
          );
        },
        onError: (e) => Alert.alert('Couldn’t record payment', e.message),
      },
    );
  };

  return (
    <>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets
        contentContainerStyle={styles.content}>
        <Flow
          payer={direction === 'i_paid' ? ledger.me : friend}
          payee={direction === 'i_paid' ? friend : ledger.me}
          me={ledger.me.id}
        />

        {/* Who pays follows from who owes; only an even balance leaves it open. */}
        {balance === 0 ? (
          <View style={styles.block}>
            <Text variant="label">Who paid?</Text>
            <Segmented
              label="Who paid"
              value={direction}
              onChange={setDirection}
              options={[
                { value: 'i_paid', label: `You paid ${name}` },
                { value: 'they_paid', label: `${name} paid you` },
              ]}
            />
          </View>
        ) : null}

        <View style={styles.block}>
          <Text variant="label">
            {balance === 0
              ? 'How much?'
              : `How much ${direction === 'i_paid' ? 'did you pay' : `did ${name} pay`}?`}
          </Text>
          <AmountInput value={amount} onChangeText={setAmount} />
          {balance !== 0 && !isFull ? (
            <View style={styles.fullRow}>
              <Chip
                label={`Whole amount · ${money(owedNow)}`}
                selected={false}
                onPress={() => {
                  setDirection(clearing);
                  setAmount(String(owedNow / 100));
                }}
              />
            </View>
          ) : null}
        </View>

        <Change before={balance} after={amountMinor ? after : balance} name={name} money={money} />
      </ScrollView>
      <StickyFooter>
        <Text variant="meta" style={styles.footNote}>
          Only records it: pay by cash, UPI or bank as usual.
        </Text>
        <Button
          label={
            !amountMinor
              ? 'Enter an amount'
              : direction === 'i_paid'
                ? `You paid ${money(amountMinor)}`
                : `${name} paid ${money(amountMinor)}`
          }
          icon="check"
          onPress={save}
          disabled={!amountMinor}
          loading={settle.isPending}
        />
      </StickyFooter>
    </>
  );
}

/** The payment itself: who hands money to whom, and how much, with an arrow between them. */
function Flow({ payer, payee, me }: { payer: User; payee: User; me: string }) {
  const label = (u: User) => (u.id === me ? 'You' : firstName(u, me));
  return (
    <Animated.View
      key={payer.id}
      entering={nativeOnly(FadeIn.duration(220))}
      style={styles.flow}
      accessible
      accessibilityLabel={`${label(payer)} pays ${label(payee)}`}>
      <View style={styles.party}>
        <Avatar name={payer.name} image={payer.image} size={56} />
        <Text style={styles.partyName} numberOfLines={1}>
          {label(payer)}
        </Text>
      </View>
      <View style={styles.wire}>
        <View style={styles.arrow}>
          <View style={styles.line} />
          <Icon name="forward" size={18} color={Colors.blush} />
        </View>
        <Text variant="meta">pays</Text>
      </View>
      <View style={styles.party}>
        <Avatar name={payee.name} image={payee.image} size={56} />
        <Text style={styles.partyName} numberOfLines={1}>
          {label(payee)}
        </Text>
      </View>
    </Animated.View>
  );
}

/** Where the two of you stand now, and once this is recorded. */
function Change({
  before,
  after,
  name,
  money,
}: {
  before: number;
  after: number;
  name: string;
  money: (minor: number) => string;
}) {
  const describe = (b: number): [string, ColorName] =>
    b === 0
      ? ['Settled up', 'settled']
      : b > 0
        ? [`${name} owes you ${money(b)}`, 'owed']
        : [`You owe ${name} ${money(-b)}`, 'owe'];
  const [nowText, nowColor] = describe(before);
  const [afterText, afterColor] =
    after === 0 ? ['Settled up ✓', 'owed' as ColorName] : describe(after);
  return (
    <View style={styles.change}>
      <View style={styles.changeSide}>
        <Text variant="label">Now</Text>
        <Text style={styles.changeText} color={nowColor}>
          {nowText}
        </Text>
      </View>
      <View style={styles.changeArrow}>
        <Icon name="forward" size={18} color={Colors.faint} />
      </View>
      <View style={styles.changeSide}>
        <Text variant="label">After</Text>
        <Text style={styles.changeText} color={afterColor}>
          {afterText}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  sheet: { flex: 1, backgroundColor: Colors.ink },
  content: { padding: Spacing.four, gap: Spacing.five },
  flow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: Spacing.four,
    paddingHorizontal: Spacing.three,
    borderRadius: Radius.lg,
    borderCurve: 'continuous',
    backgroundColor: Colors.surface,
  },
  party: { width: 76, alignItems: 'center', gap: Spacing.one },
  partyName: { fontFamily: Fonts.bold, fontSize: 16, lineHeight: 22, color: Colors.text },
  wire: { flex: 1, alignItems: 'center', gap: Spacing.one, paddingBottom: 22 },
  arrow: { flexDirection: 'row', alignItems: 'center', alignSelf: 'stretch' },
  line: { flex: 1, height: 2, marginRight: -6, borderRadius: 1, backgroundColor: Colors.blush },
  change: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.three,
    paddingTop: Spacing.three,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: Colors.hairline,
  },
  changeSide: { flex: 1, gap: Spacing.one },
  changeArrow: { paddingTop: 24 },
  changeText: { fontFamily: Fonts.semibold, fontSize: 16, lineHeight: 22 },
  block: { gap: Spacing.two },
  fullRow: { flexDirection: 'row', justifyContent: 'flex-end' },
  footNote: { textAlign: 'center', marginBottom: Spacing.two },
  missing: { padding: Spacing.four },
});
