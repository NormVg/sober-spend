import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { useAddExpense, useLedger, useRemoveWish, useWishlist } from '@/api';
import { AmountInput } from '@/components/amount-input';
import { Button } from '@/components/button';
import { Chip } from '@/components/chip';
import { showError } from '@/components/dialog';
import { EmptyState, Loading } from '@/components/screen';
import { SheetHeader } from '@/components/sheet-header';
import { StickyFooter } from '@/components/sticky-footer';
import { Text } from '@/components/text';
import { showToast } from '@/components/toast';
import { Colors, Spacing } from '@/constants/theme';
import { evaluateAmount } from '@/domain/amount';
import { CATEGORIES, type Category, type Ledger } from '@/domain/types';
import type { WishlistItem } from '@/domain/wishlist';
import { CATEGORY_META } from '@/features/ledger/categories';
import { feel } from '@/lib/feel';
import { goBack } from '@/lib/navigation';
import { play } from '@/lib/sound';

/**
 * "Bought it": the wish becomes a personal expense (just you, Shopping unless you pick another
 * kind, the price unless you paid something else), and comes off the wishlist.
 */
export default function BoughtScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data: items, isPending } = useWishlist();
  const { data: ledger, isPending: ledgerPending } = useLedger();
  // Held once found, so the sheet keeps its item while it closes after saving.
  const found = items?.find((i) => i.id === id);
  const [held, setHeld] = useState<WishlistItem | null>(null);
  if (found && found !== held) setHeld(found);
  const item = found ?? held;

  if (isPending || ledgerPending)
    return (
      <View style={styles.sheet}>
        <SheetHeader title="Bought it" />
        <Loading />
      </View>
    );
  if (!item || !ledger)
    return (
      <View style={styles.sheet}>
        <SheetHeader title="Bought it" />
        <EmptyState
          scene="torn"
          title="That’s no longer on your wishlist"
          body="It was removed or bought."
          primary={{ label: 'Back', icon: 'back', onPress: () => goBack() }}
        />
      </View>
    );
  return <BoughtForm item={item} ledger={ledger} />;
}

function BoughtForm({ item, ledger }: { item: WishlistItem; ledger: Ledger }) {
  const addExpense = useAddExpense();
  const removeWish = useRemoveWish();
  const [amount, setAmount] = useState(item.priceMinor ? String(item.priceMinor / 100) : '');
  const [category, setCategory] = useState<Category>('shopping');
  const amountMinor = evaluateAmount(amount);
  const saving = addExpense.isPending || removeWish.isPending;

  const save = async () => {
    if (!amountMinor || saving) return;
    const me = ledger.me.id;
    try {
      await addExpense.mutateAsync({
        description: item.name,
        amountMinor,
        category,
        paidBy: me,
        participantIds: [me],
        groupId: null,
      });
    } catch (e) {
      showError('Couldn’t record it', e instanceof Error ? e.message : undefined);
      return;
    }
    try {
      await removeWish.mutateAsync(item.id);
    } catch (e) {
      // The expense is in: say so, so it isn't recorded twice.
      goBack();
      showError(
        'Recorded, but still on your wishlist',
        `${e instanceof Error ? e.message : ''} Remove it from your wishlist yourself.`.trim(),
      );
      return;
    }
    goBack();
    feel.done();
    play('saved');
    showToast(`Bought: ${item.name}`);
  };

  return (
    <View style={styles.sheet}>
      <SheetHeader title="Bought it" />
      <ScrollView
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets
        contentContainerStyle={styles.content}>
        <View style={styles.head}>
          <Text variant="heading" numberOfLines={2}>
            {item.name}
          </Text>
          <Text variant="body" color="muted">
            Record it as an expense?
          </Text>
        </View>
        <AmountInput value={amount} onChangeText={setAmount} autoFocus={!item.priceMinor} />
        <View style={styles.body}>
          <View style={styles.block}>
            <Text variant="label">Kind</Text>
            <View style={styles.chips}>
              {CATEGORIES.map((c) => (
                <Chip
                  key={c}
                  label={CATEGORY_META[c].label}
                  icon={CATEGORY_META[c].icon}
                  tag={CATEGORY_META[c].color}
                  selected={category === c}
                  onPress={() => {
                    feel.select();
                    setCategory(c);
                  }}
                />
              ))}
            </View>
          </View>
          <Text variant="meta">
            Just you: it counts toward this month’s spending, and comes off your wishlist.
          </Text>
        </View>
      </ScrollView>
      <StickyFooter>
        <Button
          label={saving ? 'Saving…' : 'Save'}
          onPress={() => void save()}
          disabled={!amountMinor || saving}
        />
      </StickyFooter>
    </View>
  );
}

const styles = StyleSheet.create({
  sheet: { flex: 1, backgroundColor: Colors.ink },
  content: { paddingBottom: Spacing.four, gap: Spacing.three },
  head: { paddingHorizontal: Spacing.four, gap: Spacing.one },
  body: { paddingHorizontal: Spacing.four, gap: Spacing.four },
  block: { gap: Spacing.two },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
});
