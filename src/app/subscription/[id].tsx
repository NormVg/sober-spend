import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { useAddSubscription, useDeleteSubscription, useEditSubscription, useLedger } from '@/api';
import { AmountInput } from '@/components/amount-input';
import { Button } from '@/components/button';
import { Chip } from '@/components/chip';
import { confirmAction, showError } from '@/components/dialog';
import { Field } from '@/components/field';
import { DayCalendar } from '@/components/range-calendar';
import { EmptyState, ErrorState, Loading } from '@/components/screen';
import { Segmented } from '@/components/segmented';
import { SheetHeader } from '@/components/sheet-header';
import { StickyFooter } from '@/components/sticky-footer';
import { Text } from '@/components/text';
import { showToast } from '@/components/toast';
import { Colors, Spacing } from '@/constants/theme';
import { evaluateAmount } from '@/domain/amount';
import { dayOf, firstRenewal, parseDay, shortDay, type Day } from '@/domain/subscriptions';
import {
  CATEGORIES,
  type Category,
  type Every,
  type Ledger,
  type Subscription,
} from '@/domain/types';
import { CATEGORY_META } from '@/features/ledger/categories';
import { useCurrency } from '@/features/settings/currency';
import { formatMoney } from '@/lib/money';
import { goBack } from '@/lib/navigation';

/** Add a subscription (`id` = `new`) or change one of yours. */
export default function SubscriptionSheet() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data: ledger, error, isPending, refetch } = useLedger();
  const adding = id === 'new';
  const existing = adding ? null : (ledger?.subscriptions?.find((s) => s.id === id) ?? null);

  return (
    <View style={styles.sheet}>
      <SheetHeader title={adding ? 'New subscription' : 'Subscription'} />
      {isPending ? (
        <Loading />
      ) : error ? (
        <ErrorState error={error} onRetry={() => void refetch()} />
      ) : adding || existing ? (
        <SubscriptionForm ledger={ledger} existing={existing} />
      ) : (
        <EmptyState
          scene="torn"
          title="This subscription is gone"
          body="It was deleted. Expenses it added stay in your tab."
          primary={{ label: 'Back', icon: 'back', onPress: () => goBack('/subscriptions') }}
        />
      )}
    </View>
  );
}

/** A `YYYY-MM-DD` as a local date for the calendar. */
function toDate(day: Day): Date {
  const p = parseDay(day);
  return p ? new Date(p.y, p.m - 1, p.d) : new Date();
}

function SubscriptionForm({ ledger, existing }: { ledger: Ledger; existing: Subscription | null }) {
  const currency = useCurrency();
  const add = useAddSubscription();
  const edit = useEditSubscription();
  const remove = useDeleteSubscription();
  const today = dayOf(new Date());

  const [name, setName] = useState(existing?.name ?? '');
  const [amount, setAmount] = useState(existing ? String(existing.amountMinor / 100) : '');
  const [every, setEvery] = useState<Every>(existing?.every ?? 'month');
  const [nextOn, setNextOn] = useState<Day>(existing?.nextOn ?? firstRenewal(today, 'month'));
  // A new one's date follows Monthly/Yearly until it's picked by hand.
  const [datePicked, setDatePicked] = useState(!!existing);
  const [category, setCategory] = useState<Category>(existing?.category ?? 'bills');
  const [groupId, setGroupId] = useState<string | null>(
    existing?.groupId && ledger.groups.some((g) => g.id === existing.groupId)
      ? existing.groupId
      : null,
  );
  const [auto, setAuto] = useState(existing?.auto ?? true);
  const amountMinor = evaluateAmount(amount) ?? 0;
  const canSave = !!name.trim() && amountMinor > 0;
  const money = (minor: number) => formatMoney(minor, currency.code);

  const chooseEvery = (value: Every) => {
    setEvery(value);
    if (!datePicked) setNextOn(firstRenewal(today, value));
  };

  const save = () => {
    if (!canSave) return;
    const input = {
      name: name.trim(),
      amountMinor,
      category,
      every,
      nextOn,
      anchorDay: parseDay(nextOn)?.d,
      auto,
      groupId,
    };
    const done = {
      onSuccess: () => {
        goBack('/subscriptions');
        showToast(existing ? `Saved ${input.name}` : `Added ${input.name} · ${money(amountMinor)}`);
      },
      onError: (e: Error) => showError('Couldn’t save the subscription', e.message),
    };
    if (existing) edit.mutate({ id: existing.id, ...input }, done);
    else add.mutate(input, done);
  };

  const togglePause = () => {
    if (!existing) return;
    edit.mutate(
      { id: existing.id, paused: !existing.paused },
      {
        onSuccess: () =>
          showToast(existing.paused ? `Resumed ${existing.name}` : `Paused ${existing.name}`),
        onError: (e) => showError('Couldn’t change it', e.message),
      },
    );
  };

  const confirmDelete = () => {
    if (!existing) return;
    confirmAction({
      title: `Delete ${existing.name}?`,
      message: 'It stops being added. Expenses it already added stay in your tab.',
      confirmLabel: 'Delete subscription',
      destructive: true,
      onConfirm: () =>
        remove.mutate(existing.id, {
          onSuccess: () => {
            goBack('/subscriptions');
            showToast('Subscription deleted');
          },
          onError: (e) => showError('Couldn’t delete the subscription', e.message),
        }),
    });
  };

  return (
    <>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets
        contentContainerStyle={styles.content}>
        <AmountInput value={amount} onChangeText={setAmount} autoFocus={!existing} />
        <View style={styles.body}>
          <Field
            label="Name"
            value={name}
            onChangeText={setName}
            placeholder="Netflix, the gym, phone plan"
            maxLength={60}
            returnKeyType="done"
          />

          <View style={styles.block}>
            <Text variant="label">Renews</Text>
            <Segmented
              label="How often it renews"
              value={every}
              onChange={chooseEvery}
              options={[
                { value: 'month', label: 'Monthly' },
                { value: 'year', label: 'Yearly' },
              ]}
            />
          </View>

          <View style={styles.block}>
            <Text variant="label">Next renewal · {shortDay(nextOn, today)}</Text>
            <DayCalendar
              value={toDate(nextOn)}
              min={toDate(nextOn < today ? nextOn : today)}
              onChange={(d) => {
                setNextOn(dayOf(d));
                setDatePicked(true);
              }}
            />
          </View>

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
                  onPress={() => setCategory(c)}
                />
              ))}
            </View>
          </View>

          <View style={styles.block}>
            <Text variant="label">Who pays</Text>
            <View style={styles.chips}>
              <Chip label="Just me" selected={groupId === null} onPress={() => setGroupId(null)} />
              {ledger.groups.map((g) => (
                <Chip
                  key={g.id}
                  label={g.name}
                  selected={groupId === g.id}
                  onPress={() => setGroupId(g.id)}
                />
              ))}
            </View>
            {groupId ? (
              <Text variant="meta" color="faint">
                You pay; it’s split equally with everyone in the group when it renews. Only you see
                the subscription.
              </Text>
            ) : null}
          </View>

          <View style={styles.block}>
            <Text variant="label">When it renews</Text>
            <Segmented
              label="When it renews"
              value={auto ? 'auto' : 'ask'}
              onChange={(v) => setAuto(v === 'auto')}
              options={[
                { value: 'auto', label: 'Add it for me' },
                { value: 'ask', label: 'Ask me first' },
              ]}
            />
            <Text variant="meta" color="faint">
              {auto
                ? 'Added to your tab on the day it renews.'
                : 'On the day it renews, you’re asked to add it or skip it.'}
            </Text>
          </View>

          {existing ? (
            <View style={styles.manage}>
              <Button
                label={existing.paused ? 'Resume' : 'Pause'}
                variant="secondary"
                onPress={togglePause}
                disabled={edit.isPending}
              />
              <Button
                label="Delete subscription"
                icon="trash"
                variant="dangerGhost"
                onPress={confirmDelete}
                loading={remove.isPending}
              />
            </View>
          ) : null}
        </View>
      </ScrollView>
      <StickyFooter>
        <Button
          label={existing ? 'Save changes' : 'Add subscription'}
          onPress={save}
          disabled={!canSave}
          loading={add.isPending || edit.isPending}
        />
      </StickyFooter>
    </>
  );
}

const styles = StyleSheet.create({
  sheet: { flex: 1, backgroundColor: Colors.ink },
  content: { paddingBottom: Spacing.five },
  body: { padding: Spacing.four, gap: Spacing.four },
  block: { gap: Spacing.two },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  manage: { gap: Spacing.three, paddingTop: Spacing.three },
});
