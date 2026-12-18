import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { showError } from '@/components/dialog';
import { useLedger, useSettleUp } from '@/api';
import { Button } from '@/components/button';
import { Chip } from '@/components/chip';
import { PaymentSlip } from '@/components/payment-slip';
import { EmptyState, ErrorState, Loading } from '@/components/screen';
import { Segmented } from '@/components/segmented';
import { SheetHeader } from '@/components/sheet-header';
import { FooterPair, StickyFooter, footerSecondary } from '@/components/sticky-footer';
import { showToast } from '@/components/toast';
import { Text } from '@/components/text';
import { Colors, Spacing } from '@/constants/theme';
import { balanceAfterSettlement, pairBalance } from '@/domain/balances';
import type { Ledger, User } from '@/domain/types';
import { friendPayment } from '@/domain/upi';
import { firstName } from '@/domain/views';
import { useCurrency } from '@/features/settings/currency';
import { PayWith, useUpiHandoff } from '@/features/upi/upi-handoff';
import { formatMoney, parseMinor } from '@/lib/money';
import { goBack } from '@/lib/navigation';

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
        <EmptyState
          art={[
            { icon: 'person', color: Colors.faint },
            { icon: 'settle', color: Colors.muted },
            { icon: 'person', color: Colors.faint },
          ]}
          title="Not connected"
          body="You’re not connected with this person anymore, so there’s nothing to settle."
          primary={{ label: 'Back to people', onPress: () => goBack('/people') }}
        />
      )}
    </View>
  );
}

/**
 * Records money that changed hands outside the app (cash, UPI, a bank transfer) as a payment
 * slip: who pays whom, the amount written on it, and where you stand now and after.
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

  // Who pays follows from who owes; only an even balance leaves it to choose.
  const clearing: Direction = balance > 0 ? 'they_paid' : 'i_paid';
  const owedNow = Math.abs(balance);
  const [direction, setDirection] = useState<Direction>(clearing);
  const [amount, setAmount] = useState(balance === 0 ? '' : String(owedNow / 100));
  const amountMinor = parseMinor(amount) ?? 0;
  const after = balanceAfterSettlement(balance, amountMinor, direction);

  // You're paying, they've saved a UPI ID, and the money is rupees: pay them from here.
  const upiId = friend.upiId ?? null;
  const canPay = direction === 'i_paid' && !!upiId && currency.code === 'INR';
  const payment =
    canPay && upiId && amountMinor ? friendPayment(upiId, friend.name, amountMinor) : null;
  const handoff = useUpiHandoff(payment, amountMinor, 'The payment is recorded.');
  // Recorded, but the UPI app didn't open: the footer only opens it now, so it isn't recorded twice.
  const [recorded, setRecorded] = useState(false);

  const describe = (b: number) =>
    b === 0
      ? 'Settled up'
      : b > 0
        ? `${name} owes you ${money(b)}`
        : `You owe ${name} ${money(-b)}`;

  const recordedToast = () =>
    showToast(
      direction === 'i_paid'
        ? `Recorded: you paid ${name} ${money(amountMinor)}`
        : `Recorded: ${name} paid you ${money(amountMinor)}`,
    );

  const pay = async () => {
    if ((await handoff.handOff()) === 'stay') {
      setRecorded(true);
      return;
    }
    goBack();
    recordedToast();
  };

  const save = (thenPay: boolean) => {
    if (!amountMinor) return;
    settle.mutate(
      { withUserId: friend.id, amountMinor, direction },
      {
        onSuccess: () => {
          if (thenPay && payment) {
            // Recorded first: whether or not the app opens, the payment belongs in the tab.
            void pay();
            return;
          }
          goBack();
          recordedToast();
        },
        onError: (e) => showError('Couldn’t record the payment', e.message),
      },
    );
  };

  return (
    <>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets
        contentContainerStyle={styles.content}>
        {balance === 0 ? (
          <View style={styles.block}>
            <Text variant="meta">You’re settled up with {name}. Who paid?</Text>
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

        <PaymentSlip
          payer={direction === 'i_paid' ? ledger.me : friend}
          payee={direction === 'i_paid' ? friend : ledger.me}
          me={ledger.me.id}
          amount={amount}
          onChangeAmount={setAmount}
          stub={{
            now: describe(balance),
            after: amountMinor ? (after === 0 ? 'Settled up ✓' : describe(after)) : '—',
          }}
        />

        {canPay ? (
          <PayWith
            handoff={handoff}
            note={
              recorded
                ? 'Recorded. Choose an app above, then tap Open.'
                : `Pays ${name} at ${upiId}. Recorded first, then your app opens.`
            }
          />
        ) : null}

        {balance !== 0 && amountMinor !== owedNow ? (
          <View style={styles.fullRow}>
            <Chip
              label={`Whole amount · ${money(owedNow)}`}
              role="button"
              selected={false}
              onPress={() => setAmount(String(owedNow / 100))}
            />
          </View>
        ) : (
          <Text variant="meta" style={styles.hint}>
            Paid part of it? Tap the amount to change it.
          </Text>
        )}
        {handoff.qr}
      </ScrollView>
      <StickyFooter>
        {canPay ? (
          recorded ? (
            <FooterPair
              secondary={
                <Button
                  label="Done"
                  variant="ghost"
                  style={footerSecondary}
                  onPress={() => goBack()}
                />
              }>
              <Button label={handoff.openLabel} onPress={() => void pay()} />
            </FooterPair>
          ) : (
            <FooterPair
              secondary={
                <Button
                  label="Record only"
                  variant="ghost"
                  style={footerSecondary}
                  onPress={() => save(false)}
                  disabled={!amountMinor || settle.isPending}
                />
              }>
              <Button
                label={amountMinor ? `Pay ${money(amountMinor)}` : 'Pay'}
                onPress={() => save(true)}
                disabled={!amountMinor}
                loading={settle.isPending}
              />
            </FooterPair>
          )
        ) : (
          <>
            <Text variant="meta" style={styles.footNote}>
              Records the payment only. Pay by cash, UPI or bank transfer as usual.
            </Text>
            <Button
              label={amountMinor ? `Record ${money(amountMinor)}` : 'Enter an amount'}
              icon="check"
              onPress={() => save(false)}
              disabled={!amountMinor}
              loading={settle.isPending}
            />
          </>
        )}
      </StickyFooter>
    </>
  );
}

const styles = StyleSheet.create({
  sheet: { flex: 1, backgroundColor: Colors.ink },
  content: { padding: Spacing.four, paddingBottom: Spacing.five, gap: Spacing.four },
  block: { gap: Spacing.two },
  fullRow: { flexDirection: 'row', justifyContent: 'center' },
  hint: { textAlign: 'center' },
  footNote: { textAlign: 'center', marginBottom: Spacing.two },
});
