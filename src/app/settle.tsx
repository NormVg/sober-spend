import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Alert, ScrollView, StyleSheet, View } from 'react-native';

import { useLedger, useSettleUp } from '@/api';
import { AmountInput } from '@/components/amount-input';
import { Avatar } from '@/components/avatar';
import { Button, tapFeedback } from '@/components/button';
import { Chip } from '@/components/chip';
import { Icon } from '@/components/icon';
import { PressableScale } from '@/components/motion';
import { ErrorState, Loading } from '@/components/screen';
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
 * Records money that changed hands outside the app. The screen reads as the exchange itself:
 * who paid whom, how much, and where the two of you stand once it's recorded.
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

  const [direction, setDirection] = useState<Direction>(balance > 0 ? 'they_paid' : 'i_paid');
  const [amount, setAmount] = useState(balance === 0 ? '' : String(Math.abs(balance) / 100));
  const amountMinor = parseMinor(amount) ?? 0;

  const payer = direction === 'i_paid' ? ledger.me : friend;
  const payee = direction === 'i_paid' ? friend : ledger.me;
  const after = balanceAfterSettlement(balance, amountMinor, direction);
  // The amount that clears the balance, in the direction that clears it.
  const owedNow = Math.abs(balance);
  const clearing: Direction = balance > 0 ? 'they_paid' : 'i_paid';
  const showClear = balance !== 0 && (amountMinor !== owedNow || direction !== clearing);

  const swap = () => {
    tapFeedback();
    setDirection((d) => (d === 'i_paid' ? 'they_paid' : 'i_paid'));
  };
  const clear = () => {
    setDirection(clearing);
    setAmount(String(owedNow / 100));
  };

  const save = () => {
    if (!amountMinor) return;
    settle.mutate(
      { withUserId: friend.id, amountMinor, direction },
      {
        onSuccess: () => {
          router.back();
          showToast(
            direction === 'they_paid'
              ? `Recorded ${money(amountMinor)} from ${name}`
              : `Recorded ${money(amountMinor)} to ${name}`,
          );
        },
        onError: (e) => Alert.alert('Couldn’t record payment', e.message),
      },
    );
  };

  return (
    <>
      <ScrollView keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets>
        <View style={styles.exchange}>
          <Party user={payer} me={ledger.me.id} role="paid" />
          <PressableScale
            scaleTo={0.94}
            onPress={swap}
            style={styles.swap}
            accessibilityRole="button"
            accessibilityLabel="Swap who paid">
            <Icon name="settle" size={22} color={Colors.blush} />
          </PressableScale>
          <Party user={payee} me={ledger.me.id} role="got" />
        </View>

        <AmountInput value={amount} onChangeText={setAmount} />

        <View style={styles.body}>
          <View style={styles.now}>
            <Text variant="label">Right now</Text>
            <Text style={styles.nowLine}>
              {balance === 0 ? (
                <Text color="settled">You’re settled up with {name}</Text>
              ) : balance > 0 ? (
                <>
                  {name} owes you <Text color="owed">{money(balance)}</Text>
                </>
              ) : (
                <>
                  You owe {name} <Text color="owe">{money(-balance)}</Text>
                </>
              )}
            </Text>
            {showClear ? (
              <View style={styles.clearRow}>
                <Chip
                  label={`Settle all ${money(owedNow)}`}
                  icon="check"
                  selected={false}
                  onPress={clear}
                />
              </View>
            ) : null}
          </View>

          {amountMinor > 0 ? <Outcome after={after} name={name} money={money} /> : null}

          <Text variant="meta">
            For money that changed hands outside the app: cash, UPI or a bank transfer. It counts
            against everything between you and {name}, in every group.
          </Text>
        </View>
      </ScrollView>
      <StickyFooter>
        <Button
          label={amountMinor ? `Record ${money(amountMinor)}` : 'Enter an amount'}
          icon="check"
          onPress={save}
          disabled={!amountMinor}
          loading={settle.isPending}
        />
      </StickyFooter>
    </>
  );
}

function Party({ user, me, role }: { user: User; me: string; role: 'paid' | 'got' }) {
  const isMe = user.id === me;
  return (
    <View style={styles.party}>
      <Avatar name={user.name} image={user.image} size={56} />
      <Text style={styles.partyName} numberOfLines={1}>
        {isMe ? 'You' : firstName(user, me)}
      </Text>
      <Text variant="label">{role === 'paid' ? 'paid' : 'received'}</Text>
    </View>
  );
}

/** One plain sentence on where the two of you stand once this is recorded. */
function Outcome({
  after,
  name,
  money,
}: {
  after: number;
  name: string;
  money: (minor: number) => string;
}) {
  const [text, color]: [string, ColorName] =
    after === 0
      ? [`After this, you and ${name} are settled up.`, 'text']
      : after > 0
        ? [`After this, ${name} still owes you ${money(after)}.`, 'owed']
        : [`After this, you’ll owe ${name} ${money(-after)}.`, 'owe'];
  return (
    <View style={styles.outcome}>
      <View style={[styles.outcomeRule, { backgroundColor: Colors[color] }]} />
      <Text style={styles.outcomeText} color={color === 'text' ? 'text' : color}>
        {text}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  sheet: { flex: 1, backgroundColor: Colors.ink },
  exchange: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'center',
    gap: Spacing.three,
    paddingHorizontal: Spacing.four,
    paddingTop: Spacing.three,
    paddingBottom: Spacing.two,
  },
  party: { flex: 1, alignItems: 'center', gap: Spacing.one, maxWidth: 130 },
  partyName: { fontFamily: Fonts.bold, fontSize: 18, lineHeight: 24, marginTop: Spacing.one },
  swap: {
    marginTop: 6,
    width: 44,
    height: 44,
    borderRadius: Radius.pill,
    borderCurve: 'continuous',
    backgroundColor: Colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: { padding: Spacing.four, gap: Spacing.four },
  now: {
    gap: Spacing.one,
    paddingBottom: Spacing.three,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: Colors.hairline,
  },
  nowLine: { fontFamily: Fonts.semibold, fontSize: 18, lineHeight: 26 },
  clearRow: { flexDirection: 'row', marginTop: Spacing.two },
  outcome: { flexDirection: 'row', gap: Spacing.three, alignItems: 'stretch' },
  outcomeRule: { width: 3, borderRadius: 2 },
  outcomeText: { flex: 1, fontFamily: Fonts.bold, fontSize: 20, lineHeight: 27 },
  missing: { padding: Spacing.four },
});
