import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Alert, ScrollView, StyleSheet, View } from 'react-native';

import { useLedger, useSettleUp } from '@/api';
import { AmountInput } from '@/components/amount-input';
import { Button } from '@/components/button';
import { Chip } from '@/components/chip';
import { ErrorState, Loading } from '@/components/screen';
import { SheetHeader } from '@/components/sheet-header';
import { StickyFooter } from '@/components/sticky-footer';
import { showToast } from '@/components/toast';
import { Text } from '@/components/text';
import { Colors, Spacing } from '@/constants/theme';
import { pairBalance } from '@/domain/balances';
import type { Ledger, User } from '@/domain/types';
import { useCurrency } from '@/features/settings/currency';
import { formatMoney, parseMinor } from '@/lib/money';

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

function SettleForm({ ledger, friend }: { ledger: Ledger; friend: User }) {
  const settle = useSettleUp();
  const currency = useCurrency();
  const balance = pairBalance(
    ledger.me.id,
    friend.id,
    ledger.expenses,
    ledger.settlements,
  ).totalMinor;
  const [direction, setDirection] = useState<'i_paid' | 'they_paid'>(
    balance > 0 ? 'they_paid' : 'i_paid',
  );
  const [amount, setAmount] = useState(balance === 0 ? '' : String(Math.abs(balance) / 100));
  const amountMinor = parseMinor(amount);

  const save = () => {
    if (!amountMinor) return;
    settle.mutate(
      { withUserId: friend.id, amountMinor, direction },
      {
        onSuccess: () => {
          router.back();
          showToast(`Recorded ${formatMoney(amountMinor, currency.code)} with ${friend.name}`);
        },
        onError: (e) => Alert.alert('Couldn’t record payment', e.message),
      },
    );
  };

  return (
    <>
      <ScrollView keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets>
        <AmountInput value={amount} onChangeText={setAmount} />
        <View style={styles.body}>
          <View style={styles.chips}>
            <Chip
              label={`You paid ${friend.name}`}
              selected={direction === 'i_paid'}
              onPress={() => setDirection('i_paid')}
            />
            <Chip
              label={`${friend.name} paid you`}
              selected={direction === 'they_paid'}
              onPress={() => setDirection('they_paid')}
            />
          </View>
          <Text variant="meta">
            Record money that changed hands outside the app — cash, UPI, bank transfer. It reduces
            what’s owed across all your groups with {friend.name}.
          </Text>
        </View>
      </ScrollView>
      <StickyFooter>
        <Button
          label="Record payment"
          icon="check"
          onPress={save}
          disabled={!amountMinor}
          loading={settle.isPending}
        />
      </StickyFooter>
    </>
  );
}

const styles = StyleSheet.create({
  sheet: { flex: 1, backgroundColor: Colors.ink },
  body: { padding: Spacing.four, gap: Spacing.four },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  missing: { padding: Spacing.four },
});
