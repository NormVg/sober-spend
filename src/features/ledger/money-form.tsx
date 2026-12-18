import { useState, type ReactNode } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { useSettleUp } from '@/api';
import { AmountInput } from '@/components/amount-input';
import { Button } from '@/components/button';
import { Chip } from '@/components/chip';
import { showError } from '@/components/dialog';
import { Field } from '@/components/field';
import { PaymentSlip } from '@/components/payment-slip';
import { NoMatch, PickCard, PickRow, ShowAllRow, usePickList } from '@/components/pick-list';
import { Segmented } from '@/components/segmented';
import { FooterPair, StickyFooter, footerSecondary } from '@/components/sticky-footer';
import { showToast } from '@/components/toast';
import { Text } from '@/components/text';
import { Spacing } from '@/constants/theme';
import { evaluateAmount } from '@/domain/amount';
import { balanceAfterSettlement, pairBalance } from '@/domain/balances';
import type { Ledger, User, UserId } from '@/domain/types';
import { friendPayment } from '@/domain/upi';
import { firstName } from '@/domain/views';
import { useCurrency } from '@/features/settings/currency';
import { PayWith, useUpiHandoff } from '@/features/upi/upi-handoff';
import { formatMoney } from '@/lib/money';
import { goBack } from '@/lib/navigation';

import { givenWords } from './balance-words';
import { recentPeople } from './recent-people';

export type Direction = 'i_paid' | 'they_paid';

/**
 * Money moving between you and one person, outside any expense: paid back, or lent. It changes
 * what's owed between you and never your spending, so the form never asks which it was, only
 * which way it went. One form for both ways in:
 *
 * - `settle` (Settle up): the person is fixed, the amount starts at what's owed, and it reads
 *   as a payment slip. Who pays follows from who owes; only an even balance asks.
 * - `gave` / `got` (Add · Gave / Got): the big amount, one person you pick, and which way is
 *   given by the choice.
 *
 * Both take a note ("What for?") and, when you're the one giving to someone with a UPI ID,
 * pay them from here: recorded first, then the UPI app opens.
 */
export function MoneyForm({
  ledger,
  kind,
  friendId,
  amount: controlledAmount,
  onChangeAmount,
  header,
  kinds,
}: {
  ledger: Ledger;
  kind: 'settle' | 'gave' | 'got';
  /** Settle up: the person. Gave/Got: who's picked to begin with, if anyone. */
  friendId?: UserId;
  /** The amount as typed, when the screen keeps it (so it survives switching forms). */
  amount?: string;
  onChangeAmount?: (value: string) => void;
  /** Sits at the top of the form's scroll, above everything else. */
  header?: ReactNode;
  /** The kind chips, under the person (Add · Gave / Got). */
  kinds?: ReactNode;
}) {
  const settle = useSettleUp();
  const currency = useCurrency();
  const money = (minor: number) => formatMoney(minor, currency.code);
  const me = ledger.me.id;

  const [personId, setPersonId] = useState<UserId | null>(
    friendId && ledger.users[friendId] ? friendId : null,
  );
  const friend: User | null = personId ? (ledger.users[personId] ?? null) : null;
  const name = friend ? firstName(friend, me) : '';
  const balance = friend
    ? pairBalance(me, friend.id, ledger.expenses, ledger.settlements).totalMinor
    : 0;

  // Settle up: who pays follows from who owes; only an even balance leaves it to choose.
  const [chosen, setChosen] = useState<Direction>(balance > 0 ? 'they_paid' : 'i_paid');
  const direction: Direction = kind === 'gave' ? 'i_paid' : kind === 'got' ? 'they_paid' : chosen;
  const owedNow = Math.abs(balance);

  const [ownAmount, setOwnAmount] = useState(
    kind === 'settle' && balance !== 0 ? String(owedNow / 100) : '',
  );
  const amount = controlledAmount ?? ownAmount;
  const setAmount = onChangeAmount ?? setOwnAmount;
  const amountMinor = evaluateAmount(amount) ?? 0;
  const [note, setNote] = useState('');
  const after = balanceAfterSettlement(balance, amountMinor, direction);

  // You're giving, they've saved a UPI ID, and the money is rupees: pay them from here.
  const upiId = friend?.upiId ?? null;
  const canPay = direction === 'i_paid' && !!upiId && currency.code === 'INR';
  const payment =
    canPay && friend && upiId && amountMinor
      ? friendPayment(upiId, friend.name, amountMinor)
      : null;
  const handoff = useUpiHandoff(payment, amountMinor, 'It’s recorded.');
  // Recorded, but the UPI app didn't open: the footer only opens it now, so it isn't recorded twice.
  const [recorded, setRecorded] = useState(false);

  const describe = (b: number) =>
    b === 0
      ? 'Settled up'
      : b > 0
        ? `${name} owes you ${money(b)}`
        : `You owe ${name} ${money(-b)}`;

  const recordedToast = () =>
    friend && showToast(`${givenWords(direction === 'i_paid', name)} ${money(amountMinor)}`);

  const pay = async () => {
    if ((await handoff.handOff()) === 'stay') {
      setRecorded(true);
      return;
    }
    goBack();
    recordedToast();
  };

  const save = (thenPay: boolean) => {
    if (!amountMinor || !friend) return;
    settle.mutate(
      { withUserId: friend.id, amountMinor, direction, note: note.trim() || null },
      {
        onSuccess: () => {
          if (thenPay && payment) {
            // Recorded first: whether or not the app opens, the money belongs in the tab.
            void pay();
            return;
          }
          goBack();
          recordedToast();
        },
        onError: (e) => showError('Couldn’t record it', e.message),
      },
    );
  };

  const canSave = !!amountMinor && !!friend;
  const noteField = (
    <Field
      label="Note"
      value={note}
      onChangeText={setNote}
      placeholder="What for? (optional)"
      maxLength={80}
      returnKeyType="done"
    />
  );

  return (
    <>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets
        contentContainerStyle={kind === 'settle' ? styles.settleContent : styles.content}>
        {header}
        {kind === 'settle' && friend ? (
          <>
            {balance === 0 ? (
              <View style={styles.block}>
                <Text variant="meta">You’re settled up with {name}. Who gave?</Text>
                <Segmented
                  label="Who gave"
                  value={chosen}
                  onChange={setChosen}
                  options={[
                    { value: 'i_paid', label: `You gave ${name}` },
                    { value: 'they_paid', label: `${name} gave you` },
                  ]}
                />
              </View>
            ) : null}

            <PaymentSlip
              payer={direction === 'i_paid' ? ledger.me : friend}
              payee={direction === 'i_paid' ? friend : ledger.me}
              me={me}
              amount={amount}
              onChangeAmount={setAmount}
              stub={{
                now: describe(balance),
                after: amountMinor ? (after === 0 ? 'Settled up ✓' : describe(after)) : '—',
              }}
            />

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
              <Text variant="meta" style={styles.center}>
                Paid part of it? Tap the amount to change it.
              </Text>
            )}
            {noteField}
          </>
        ) : (
          <>
            <AmountInput value={amount} onChangeText={setAmount} autoFocus={!amount} />
            <View style={styles.body}>
              {kinds ? (
                <View style={styles.kinds}>
                  <Text variant="label">Kind</Text>
                  {kinds}
                </View>
              ) : null}
              <PersonPicker ledger={ledger} selected={personId} onPick={setPersonId} />
              <Text variant="meta" color="muted">
                {kind === 'gave'
                  ? `Money you gave to ${name || 'someone'}: lent, or paid back. It changes what’s owed between you, not your spending.`
                  : `Money ${name || 'someone'} gave you: paid back, or lent to you. It changes what’s owed between you, not your spending.`}
              </Text>
              {friend && amountMinor ? (
                <Text variant="meta" color="faint">
                  Now: {describe(balance)}. After: {describe(after)}.
                </Text>
              ) : null}
              {noteField}
            </View>
          </>
        )}

        {canPay ? (
          <View style={kind === 'settle' ? undefined : styles.payWith}>
            <PayWith
              handoff={handoff}
              note={
                recorded
                  ? 'Recorded. Choose an app above, then tap Open.'
                  : `Pays ${name} at ${upiId}. Recorded first, then your app opens.`
              }
            />
          </View>
        ) : null}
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
                  disabled={!canSave || settle.isPending}
                />
              }>
              <Button
                label={amountMinor ? `Pay ${money(amountMinor)}` : 'Pay'}
                onPress={() => save(true)}
                disabled={!canSave}
                loading={settle.isPending}
              />
            </FooterPair>
          )
        ) : (
          <>
            {kind === 'settle' ? (
              <Text variant="meta" style={[styles.center, styles.footNote]}>
                Records it only. Pay by cash, UPI or bank transfer as usual.
              </Text>
            ) : null}
            <Button
              label={
                !friend && kind !== 'settle'
                  ? 'Pick a person'
                  : amountMinor
                    ? `Save ${money(amountMinor)}`
                    : 'Enter an amount'
              }
              icon="check"
              onPress={() => save(false)}
              disabled={!canSave}
              loading={settle.isPending}
            />
          </>
        )}
      </StickyFooter>
    </>
  );
}

/**
 * One person, picked from everyone you're connected to: the people you split with last first,
 * a few at a time, a search for the rest.
 */
function PersonPicker({
  ledger,
  selected,
  onPick,
}: {
  ledger: Ledger;
  selected: UserId | null;
  onPick: (id: UserId) => void;
}) {
  const nameOf = (id: UserId) => ledger.users[id]?.name ?? 'Someone';
  const list = usePickList({
    ids: ledger.friendIds,
    selected: selected ? [selected] : [],
    rank: recentPeople(ledger.expenses, ledger.me.id),
    nameOf,
  });

  if (ledger.friendIds.length === 0)
    return (
      <View style={styles.block}>
        <Text variant="label">Who</Text>
        <Text variant="meta" color="muted">
          Connect with someone first: scan their code from People.
        </Text>
      </View>
    );

  return (
    <View style={styles.block}>
      <Text variant="label">Who</Text>
      <PickCard
        search={
          list.searchable
            ? { value: list.query, onChangeText: list.setQuery, placeholder: 'Search people' }
            : undefined
        }>
        {list.rows.length === 0 ? <NoMatch query={list.query} /> : null}
        {list.rows.map((id, i) => {
          const user = ledger.users[id];
          return (
            <PickRow
              key={id}
              label={nameOf(id)}
              checked={selected === id}
              onPress={() => onPick(id)}
              avatar={{ name: nameOf(id), image: user?.image }}
              divider={i > 0}
              entering={list.entering(id)}
            />
          );
        })}
        {list.hidden > 0 ? (
          <ShowAllRow total={list.total} hidden={list.hidden} onPress={list.expand} />
        ) : null}
      </PickCard>
    </View>
  );
}

const styles = StyleSheet.create({
  content: { paddingBottom: Spacing.five },
  settleContent: { padding: Spacing.four, paddingBottom: Spacing.five, gap: Spacing.four },
  body: { padding: Spacing.four, gap: Spacing.four },
  block: { gap: Spacing.two },
  payWith: { paddingHorizontal: Spacing.four },
  fullRow: { flexDirection: 'row', justifyContent: 'center' },
  center: { textAlign: 'center' },
  footNote: { marginBottom: Spacing.two },
  kinds: { gap: Spacing.two },
});
