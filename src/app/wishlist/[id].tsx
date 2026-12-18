import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { useAddWish, useEditWish, useRemoveWish, useWishlist } from '@/api';
import { Button } from '@/components/button';
import { confirmAction, showError } from '@/components/dialog';
import { Field } from '@/components/field';
import { EmptyState, Loading } from '@/components/screen';
import { SheetHeader } from '@/components/sheet-header';
import { StickyFooter } from '@/components/sticky-footer';
import { Text } from '@/components/text';
import { showToast } from '@/components/toast';
import { Colors, Spacing } from '@/constants/theme';
import { MAX_WISH_LINK, MAX_WISH_NAME, normalizeLink, type WishlistItem } from '@/domain/wishlist';
import { useCurrency } from '@/features/settings/currency';
import { formatDigits, parseMinor } from '@/lib/money';
import { goBack } from '@/lib/navigation';

/** The largest price the server takes, in minor units (as for any amount). */
const MAX_PRICE_MINOR = 1_000_000_000;

/** Add something to the wishlist (`id` is "new"), or change or remove one already on it. */
export default function WishScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data: items, isPending } = useWishlist();
  const adding = id === 'new';
  // Held once found, so the sheet keeps its item while it closes after removing it.
  const found = adding ? undefined : items?.find((i) => i.id === id);
  const [held, setHeld] = useState<WishlistItem | null>(null);
  if (found && found !== held) setHeld(found);
  const item = found ?? held;

  if (!adding && isPending)
    return (
      <View style={styles.sheet}>
        <SheetHeader title="Wishlist" />
        <Loading />
      </View>
    );
  if (!adding && !item)
    return (
      <View style={styles.sheet}>
        <SheetHeader title="Wishlist" />
        <EmptyState
          scene="torn"
          title="That’s no longer on your wishlist"
          body="It was removed or bought."
          primary={{ label: 'Back', icon: 'back', onPress: () => goBack() }}
        />
      </View>
    );
  // Keyed, so the form starts from the item as it is now.
  return <WishForm key={item?.id ?? 'new'} item={item ?? null} />;
}

function WishForm({ item }: { item: WishlistItem | null }) {
  const currency = useCurrency();
  const add = useAddWish();
  const edit = useEditWish();
  const remove = useRemoveWish();
  const [name, setName] = useState(item?.name ?? '');
  const [priceText, setPriceText] = useState(
    item?.priceMinor ? formatDigits(item.priceMinor, currency.code) : '',
  );
  const [linkText, setLinkText] = useState(item?.link ?? '');

  const trimmed = name.trim();
  const priceTyped = priceText.trim();
  const parsed = priceTyped ? parseMinor(priceTyped) : null;
  const priceMinor = parsed !== null && parsed <= MAX_PRICE_MINOR ? parsed : null;
  const priceInvalid = !!priceTyped && priceMinor === null;
  const link = normalizeLink(linkText);

  const changed =
    !item || trimmed !== item.name || priceMinor !== item.priceMinor || link !== item.link;
  const canSave = !!trimmed && !priceInvalid && changed;
  const saving = add.isPending || edit.isPending;

  const save = () => {
    if (!canSave || saving) return;
    const input = { name: trimmed, priceMinor, link };
    const done = {
      onSuccess: () => {
        goBack();
        showToast(item ? 'Wishlist updated' : `Added to wishlist: ${trimmed}`);
      },
      onError: (e: Error) => showError('Couldn’t save it', e.message),
    };
    if (item) edit.mutate({ id: item.id, ...input }, done);
    else add.mutate(input, done);
  };

  const confirmRemove = () => {
    if (!item) return;
    confirmAction({
      title: 'Remove from wishlist?',
      message: `${item.name} comes off your wishlist.`,
      confirmLabel: 'Remove from wishlist',
      destructive: true,
      onConfirm: () =>
        remove.mutate(item.id, {
          onSuccess: () => {
            goBack();
            showToast('Removed from wishlist');
          },
          onError: (e) => showError('Couldn’t remove it', e.message),
        }),
    });
  };

  return (
    <View style={styles.sheet}>
      <SheetHeader title={item ? 'Wishlist' : 'Add to wishlist'} />
      <ScrollView
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets
        contentContainerStyle={styles.content}>
        <Field
          label="What you want"
          value={name}
          onChangeText={setName}
          placeholder="AirPods, a desk lamp…"
          autoFocus={!item}
          autoCapitalize="sentences"
          maxLength={MAX_WISH_NAME}
          returnKeyType="next"
        />

        <Field
          label={`Price (${currency.symbol})`}
          value={priceText}
          onChangeText={setPriceText}
          placeholder="Optional"
          keyboardType="decimal-pad"
          maxLength={14}
          returnKeyType="done"
        />
        <Text variant="meta" color={priceInvalid ? 'owe' : undefined}>
          {priceInvalid
            ? 'Enter a price above zero, or leave it empty.'
            : 'With a price, your wishlist says whether it fits this month’s budget.'}
        </Text>

        <Field
          label="Link"
          value={linkText}
          onChangeText={setLinkText}
          placeholder="Optional · where to buy it"
          keyboardType="url"
          autoCapitalize="none"
          autoCorrect={false}
          maxLength={MAX_WISH_LINK}
          returnKeyType="done"
          onSubmitEditing={save}
        />

        {item ? (
          <View style={styles.danger}>
            <Button
              label="Remove from wishlist"
              icon="trash"
              variant="dangerGhost"
              onPress={confirmRemove}
              loading={remove.isPending}
            />
          </View>
        ) : null}
      </ScrollView>
      <StickyFooter>
        <Button label={saving ? 'Saving…' : 'Save'} onPress={save} disabled={!canSave || saving} />
      </StickyFooter>
    </View>
  );
}

const styles = StyleSheet.create({
  sheet: { flex: 1, backgroundColor: Colors.ink },
  content: { padding: Spacing.four, gap: Spacing.three },
  danger: { marginTop: Spacing.four, alignItems: 'center' },
});
