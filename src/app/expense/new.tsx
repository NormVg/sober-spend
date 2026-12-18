import { router, useLocalSearchParams } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { ScrollView, StyleSheet, TextInput, View } from 'react-native';
import Animated, { FadeOut } from 'react-native-reanimated';

import {
  useAddExpense,
  useAddSubscription,
  useEditExpense,
  useExpenseToPayment,
  useLedger,
} from '@/api';
import { AmountInput } from '@/components/amount-input';
import { AvatarStack } from '@/components/avatar';
import { Button } from '@/components/button';
import { confirmAction, showError } from '@/components/dialog';
import { Chip } from '@/components/chip';
import { Field } from '@/components/field';
import { Icon } from '@/components/icon';
import { PressableScale, riseIn } from '@/components/motion';
import { NoMatch, PickCard, PickRow, ShowAllRow, usePickList } from '@/components/pick-list';
import { ErrorState, Loading } from '@/components/screen';
import { Segmented } from '@/components/segmented';
import { SheetHeader } from '@/components/sheet-header';
import { FooterPair, StickyFooter, footerSecondary } from '@/components/sticky-footer';
import { showToast } from '@/components/toast';
import { Text } from '@/components/text';
import { Colors, Fonts, Radius, Spacing } from '@/constants/theme';
import { splitWithFixed, type SplitResult } from '@/domain/balances';
import { evaluateAmount } from '@/domain/amount';
import {
  CATEGORIES,
  type Category,
  type Every,
  type Expense,
  type Ledger,
  type UserId,
  expenseName,
} from '@/domain/types';
import { CATEGORY_META } from '@/features/ledger/categories';
import { moneyGivenShape } from '@/features/ledger/derive';
import { MoneyForm } from '@/features/ledger/money-form';
import { recentPeople } from '@/features/ledger/recent-people';
import { PayWith, useUpiHandoff } from '@/features/upi/upi-handoff';
import { useCurrency } from '@/features/settings/currency';
import { lastGroupSetting, useLastGroupId } from '@/features/settings/last-group';
import { guessCategory, guessRepeats } from '@/domain/category-guess';
import { dayOf, firstRenewal, parseDay, shortDay } from '@/domain/subscriptions';
import { parseUpiPayload, payeeName, type UpiPayment } from '@/domain/upi';
import { formatDigits, formatMoney, parseMinor } from '@/lib/money';
import { goBack } from '@/lib/navigation';
import { joinNames } from '@/lib/plural';
import { matchesQuery } from '@/lib/search';

/**
 * Who the expense is split with: one of three, never two at once. A group scope with no id is
 * the moment between tapping Group and choosing one: only the list of groups shows.
 */
type Scope = { kind: 'personal' } | { kind: 'friends' } | { kind: 'group'; id: string | null };

export default function NewExpenseScreen() {
  const params = useLocalSearchParams<{ expenseId?: string; code?: string }>();
  const { data: ledger, error, isPending, refetch } = useLedger();
  // A scanned payment code prefills the form and adds the handoff to a UPI app; splitting,
  // shares and everything else in the form stay exactly as they are for any expense.
  const payment = !params.expenseId && params.code ? parseUpiPayload(params.code) : null;

  if (isPending || error)
    return (
      <View style={styles.sheet}>
        <SheetHeader
          title={params.expenseId ? 'Edit expense' : payment ? 'Pay & record' : 'New expense'}
        />
        {isPending ? <Loading /> : <ErrorState error={error} onRetry={() => void refetch()} />}
      </View>
    );
  return <AddSheet ledger={ledger} payment={payment} />;
}

/** What Add records: money spent (an expense), or money given or got between two people. */
type Mode = 'spent' | 'gave' | 'got';

/**
 * Add: Spent · Gave · Got. Spent is an expense, the default. Gave and Got are money moving
 * between you and one person (lent, or paid back): it changes what's owed between you and is
 * never spending. Editing an expense opens on Spent alone.
 */
function AddSheet({ ledger, payment }: { ledger: Ledger; payment: UpiPayment | null }) {
  const params = useLocalSearchParams<{ expenseId?: string; friendId?: string }>();
  // The sheet is the form for both: with an expense's id it opens on that expense, ready to change.
  const editing = params.expenseId
    ? (ledger.expenses.find((e) => e.id === params.expenseId) ?? null)
    : null;
  // Paying someone you're connected to, by the UPI ID they saved: that's money given, not
  // spending. The form opens on Gave with them, and one tap goes back to an expense.
  const payee = payment
    ? ledger.friendIds
        .map((id) => ledger.users[id])
        .find((u) => !!u?.upiId && u.upiId.toLowerCase() === payment.pa.toLowerCase())
    : undefined;
  const [mode, setMode] = useState<Mode>(payee && !payment?.mandate ? 'gave' : 'spent');
  const [amount, setAmount] = useState(
    editing
      ? String(editing.amountMinor / 100)
      : payment?.amountMinor
        ? String(payment.amountMinor / 100)
        : '',
  );

  // Editing a loan or repayment that was saved as an expense: its Gave or Got chip turns it
  // into what it was, after asking.
  const toPayment = useExpenseToPayment();
  const shape = editing ? moneyGivenShape(editing, ledger.me.id) : null;
  const convert = () => {
    if (!editing || !shape) return;
    confirmAction({
      title: shape === 'gave' ? 'Make it money you gave?' : 'Make it money you got?',
      message: 'It moves out of your spending and stays in what’s owed between you.',
      confirmLabel: shape === 'gave' ? 'Make it money you gave' : 'Make it money you got',
      onConfirm: () =>
        toPayment.mutate(editing.id, {
          onSuccess: () => {
            // The expense is gone, so its page is too: go back to the tab.
            router.dismissTo('/');
            showToast(shape === 'gave' ? 'Moved to money you gave' : 'Moved to money you got');
          },
          onError: (e) => showError('Couldn’t change it', e.message),
        }),
    });
  };

  const [startCategory, setStartCategory] = useState<Category | null>(null);
  const backToSpent = (c?: Category) => {
    if (c) setStartCategory(c);
    setMode('spent');
  };

  // Gave and Got are two more kinds at the end of the row: picking one turns the sheet into a
  // record of money between two people, picking a spending kind turns it back.
  const header =
    mode === 'gave' && payee ? (
      <View style={styles.note}>
        <Text variant="meta" color="muted">
          Paying {payee.name.split(' ')[0] ?? payee.name}? This counts as money you gave, not
          spending.
        </Text>
        <PressableScale
          scaleTo={0.98}
          onPress={() => backToSpent()}
          accessibilityRole="button"
          accessibilityLabel="It’s an expense. Switch to a spending kind"
          style={styles.link}>
          <Text variant="meta" color="text" style={styles.linkText}>
            It’s an expense
          </Text>
        </PressableScale>
      </View>
    ) : null;

  const title = editing
    ? 'Edit expense'
    : mode === 'gave'
      ? 'Money you gave'
      : mode === 'got'
        ? 'Money you got'
        : payment
          ? 'Pay & record'
          : 'New expense';

  return (
    <View style={styles.sheet}>
      <SheetHeader title={title} />
      {mode === 'spent' ? (
        <ExpenseForm
          ledger={ledger}
          editing={editing}
          payment={payment}
          amount={amount}
          onChangeAmount={setAmount}
          header={header}
          startCategory={startCategory}
          onMoney={editing ? (shape ? convert : undefined) : setMode}
          moneyKinds={editing ? (shape ? [shape] : []) : ['gave', 'got']}
        />
      ) : (
        <MoneyForm
          ledger={ledger}
          kind={mode}
          friendId={payee?.id ?? params.friendId}
          amount={amount}
          onChangeAmount={setAmount}
          header={header}
          kinds={
            <KindChips
              selected={mode}
              onPick={(k) => (k === 'gave' || k === 'got' ? setMode(k) : backToSpent(k))}
            />
          }
        />
      )}
    </View>
  );
}

/** Every spending kind, then Gave and Got: one row of chips for "what was it?". */
function KindChips({
  selected,
  onPick,
  money = ['gave', 'got'],
}: {
  selected: Category | 'gave' | 'got';
  onPick: (kind: Category | 'gave' | 'got') => void;
  /** Which of Gave and Got to show. */
  money?: ('gave' | 'got')[];
}) {
  return (
    <View style={styles.chips}>
      {CATEGORIES.map((c) => (
        <Chip
          key={c}
          label={CATEGORY_META[c].label}
          icon={CATEGORY_META[c].icon}
          tag={CATEGORY_META[c].color}
          selected={selected === c}
          onPress={() => onPick(c)}
        />
      ))}
      {money.length ? (
        <>
          {money.includes('gave') ? (
            <Chip
              label="Gave"
              icon="settle"
              tag={Colors.owed}
              selected={selected === 'gave'}
              onPress={() => onPick('gave')}
            />
          ) : null}
          {money.includes('got') ? (
            <Chip
              label="Got"
              icon="settle"
              tag={Colors.owed}
              selected={selected === 'got'}
              onPress={() => onPick('got')}
            />
          ) : null}
        </>
      ) : null}
    </View>
  );
}

function ExpenseForm({
  ledger,
  editing,
  payment,
  amount,
  onChangeAmount: setAmount,
  header,
  startCategory,
  onMoney,
  moneyKinds,
}: {
  ledger: Ledger;
  editing: Expense | null;
  payment: UpiPayment | null;
  /** Kept by the sheet, so switching between Spent, Gave and Got keeps what was typed. */
  amount: string;
  onChangeAmount: (value: string) => void;
  header: ReactNode;
  /** The kind picked on the Gave/Got form before switching back here. */
  startCategory?: Category | null;
  /** Picking Gave or Got. Left out when editing: an expense stays an expense. */
  onMoney?: (kind: 'gave' | 'got') => void;
  /** Which of Gave and Got to offer. */
  moneyKinds: ('gave' | 'got')[];
}) {
  const params = useLocalSearchParams<{ groupId?: string; friendId?: string }>();
  const currency = useCurrency();
  const add = useAddExpense();
  const edit = useEditExpense();
  const lastGroupId = useLastGroupId();
  const me = ledger.me.id;
  // Set once the row is saved and the chosen UPI app wouldn't open, so a second tap can't
  // record the expense twice; the footer then only opens the app.
  const [recorded, setRecorded] = useState(false);

  const initialScope: Scope = editing
    ? editing.groupId
      ? { kind: 'group', id: editing.groupId }
      : editing.splits.some((s) => s.userId !== me)
        ? { kind: 'friends' }
        : { kind: 'personal' }
    : params.groupId
      ? { kind: 'group', id: params.groupId }
      : params.friendId
        ? { kind: 'friends' }
        : { kind: 'personal' };

  const [description, setDescription] = useState(
    editing?.description ?? (payment ? payeeName(payment).slice(0, 60) : ''),
  );
  // A payment code often says what it's for (a shop's category code, "SWIGGY" on the code).
  const guess = !editing && payment ? guessCategory(payment) : null;
  const [category, setCategory] = useState<Category>(
    editing?.category ?? startCategory ?? (payment ? (guess ?? 'other') : 'food'),
  );
  // The hint under the kinds holds until the person picks one themselves.
  const [guessed, setGuessed] = useState(guess !== null);
  // Netflix on the code, or an AutoPay mandate: it probably repeats. Only when adding.
  const repeatsGuess = !editing && payment ? guessRepeats(payment) : null;
  const [repeats, setRepeats] = useState<'no' | Every>(repeatsGuess ?? 'no');
  const [repeatsGuessed, setRepeatsGuessed] = useState(repeatsGuess !== null);
  const addSubscription = useAddSubscription();
  const [scope, setScope] = useState<Scope>(initialScope);
  const [participants, setParticipants] = useState<UserId[]>(() =>
    editing
      ? editing.splits.map((s) => s.userId)
      : defaultParticipants(initialScope, ledger, params.friendId),
  );
  const [paidBy, setPaidBy] = useState<UserId>(editing?.paidBy ?? me);
  // Unequal shares keep their shape: exact mode, each person's amount already written in.
  const [mode, setMode] = useState<'equal' | 'exact'>(() => {
    if (!editing) return 'equal';
    const shares = editing.splits.map((s) => s.shareMinor);
    return shares.every((s) => s === shares[0]) ? 'equal' : 'exact';
  });
  const [exact, setExact] = useState<Record<UserId, string>>(() => {
    if (!editing) return {};
    const shares = editing.splits.map((s) => s.shareMinor);
    if (shares.every((s) => s === shares[0])) return {};
    return Object.fromEntries(
      editing.splits.map((s) => [s.userId, formatDigits(s.shareMinor, currency.code)]),
    );
  });
  const [pickingGroup, setPickingGroup] = useState(false);
  // Where to go back to when Group is tapped again before a group is chosen.
  const [beforeGroup, setBeforeGroup] = useState<Scope>(initialScope);
  // The group chosen last here, else on this phone: listed first when the groups open.
  const [pickedGroupId, setPickedGroupId] = useState<string | null>(null);
  const selectedGroup =
    scope.kind === 'group' && scope.id
      ? (ledger.groups.find((g) => g.id === scope.id) ?? null)
      : null;
  const choosingGroup = scope.kind === 'group' && (pickingGroup || !scope.id);

  // A group made from the picker comes back as the last-used group: select it.
  const [seenLastGroupId, setSeenLastGroupId] = useState(lastGroupId);
  if (lastGroupId !== seenLastGroupId) {
    setSeenLastGroupId(lastGroupId);
    if (lastGroupId && ledger.groups.some((g) => g.id === lastGroupId)) {
      setPickingGroup(false);
      setPickedGroupId(lastGroupId);
      chooseScope({ kind: 'group', id: lastGroupId });
    }
  }

  const amountMinor = evaluateAmount(amount);
  const candidates = candidatesFor(scope, ledger);
  const nameOf = (id: UserId) => (id === me ? 'You' : (ledger.users[id]?.name ?? 'Someone'));
  const money = (minor: number) => formatMoney(minor, currency.code);

  function chooseScope(next: Scope) {
    setScope(next);
    setParticipants(defaultParticipants(next, ledger));
    setPaidBy(me);
    setExact({});
  }

  /** Just me or Friends: that scope alone, and any open list of groups closes. */
  function pickScope(next: Scope) {
    setPickingGroup(false);
    chooseScope(next);
  }

  /**
   * Group: from another scope it becomes the selected one at once, showing only the groups
   * until one is chosen. Tapped again before choosing, it goes back to the split as it was.
   * With a group chosen, it opens or closes the list to change it.
   */
  function tapGroup() {
    if (scope.kind !== 'group') {
      setBeforeGroup(scope);
      setScope({ kind: 'group', id: null });
      setPickingGroup(true);
    } else if (!scope.id) {
      setScope(beforeGroup.kind === 'group' ? { kind: 'personal' } : beforeGroup);
      setPickingGroup(false);
    } else setPickingGroup((open) => !open);
  }

  function pickGroup(id: string) {
    setPickingGroup(false);
    setPickedGroupId(id);
    // The same group again keeps who's in and the shares as they are.
    if (scope.kind === 'group' && scope.id === id) return;
    chooseScope({ kind: 'group', id });
  }

  const toggle = (id: UserId) => {
    const next = participants.includes(id)
      ? participants.filter((p) => p !== id)
      : [...participants, id];
    setParticipants(next);
    if (!next.includes(paidBy) && scope.kind !== 'group') setPaidBy(me);
  };

  const exactMode = scope.kind !== 'personal' && participants.length >= 2 && mode === 'exact';
  const fixed: Partial<Record<UserId, number>> = {};
  if (exactMode)
    for (const id of participants) {
      const v = parseShare(exact[id] ?? '');
      if (v !== undefined) fixed[id] = v;
    }
  const split = amountMinor ? splitWithFixed(amountMinor, participants, fixed) : null;

  // A subscription is mine or a group's; a split with friends outside a group can't repeat.
  const canRepeat = !editing && scope.kind !== 'friends';

  const canSave =
    !!amountMinor &&
    participants.length > 0 &&
    !!split?.ok &&
    !(scope.kind === 'group' && !scope.id);

  // A scanned payment is live only while adding a new expense; editing one never opens an app.
  const payCode = editing ? null : payment;
  const payee = payCode ? payeeName(payCode) : '';
  // The same shop twice in a day is ordinary; the same amount twice is worth pointing out.
  // It's only a hint — the second coffee still goes in if they say so.
  const duplicate =
    payCode && payee && amountMinor
      ? ledger.expenses.some(
          (e) =>
            e.paidBy === me &&
            e.amountMinor === amountMinor &&
            new Date(e.createdAt).toDateString() === new Date().toDateString() &&
            samePayee(e.description, payee),
        )
      : false;

  const handoff = useUpiHandoff(payCode, amountMinor ?? 0, 'Your expense is saved.');

  /** Sends the payment to the chosen UPI app. The expense is already saved when this runs. */
  const handOff = async (minor: number, announce: boolean) => {
    if ((await handoff.handOff()) === 'stay') {
      setRecorded(true);
      return;
    }
    goBack();
    if (announce) showToast(`Added ${expenseName(description, category)} · ${money(minor)}`);
  };

  const save = (thenPay: boolean) => {
    if (!amountMinor) return;
    const input = {
      description,
      amountMinor,
      category,
      paidBy,
      participantIds: participants,
      groupId: (scope.kind === 'group' ? scope.id : null) as string | null,
      fixedShares: exactMode ? fixed : undefined,
    };
    if (editing) {
      edit.mutate(
        { ...input, id: editing.id },
        {
          onSuccess: () => {
            if (scope.kind === 'group' && scope.id) lastGroupSetting.set(scope.id);
            goBack();
            showToast(`Updated ${expenseName(description, category)} · ${money(amountMinor)}`);
          },
          onError: (e) => showError('Couldn’t save the expense', e.message),
        },
      );
      return;
    }
    add.mutate(input, {
      onSuccess: () => {
        if (scope.kind === 'group' && scope.id) lastGroupSetting.set(scope.id);
        // Repeats: the expense is today's; the subscription takes it from the next one.
        if (canRepeat && repeats !== 'no') {
          const today = dayOf(new Date());
          addSubscription.mutate(
            {
              name: expenseName(description, category).slice(0, 60),
              amountMinor,
              category,
              every: repeats,
              nextOn: firstRenewal(today, repeats),
              anchorDay: parseDay(today)?.d,
              auto: true,
              groupId: input.groupId,
            },
            { onError: (e) => showError('Couldn’t add the subscription', e.message) },
          );
        }
        if (thenPay && payCode) {
          // Recorded first: whether or not the app opens, the spend belongs in the tab.
          void handOff(amountMinor, true);
          return;
        }
        goBack();
        showToast(`Added ${expenseName(description, category)} · ${money(amountMinor)}`);
      },
      onError: (e) => showError('Couldn’t save the expense', e.message),
    });
  };

  return (
    <>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets
        contentContainerStyle={styles.content}>
        {header}
        {payCode ? (
          <View
            style={styles.payTo}
            accessible
            accessibilityLabel={`Paying ${payee}, ${payCode.pa}`}>
            <Text variant="label">Paying</Text>
            <Text variant="heading" numberOfLines={1}>
              {payee}
            </Text>
            <Text variant="meta" numberOfLines={2}>
              {payCode.pa}
              {payCode.note ? ` · “${payCode.note}”` : ''}
            </Text>
          </View>
        ) : null}
        <AmountInput value={amount} onChangeText={setAmount} autoFocus={!payment?.amountMinor} />

        <View style={styles.body}>
          <Field
            label="What for"
            value={description}
            onChangeText={setDescription}
            placeholder={`Optional · ${expenseName('', category)} if left empty`}
            maxLength={60}
            returnKeyType="done"
          />
          {duplicate && amountMinor ? (
            <View style={styles.note}>
              <Text variant="meta" color="muted">
                {money(amountMinor)} for {payee} is already in your tab today. This would be a
                second one.
              </Text>
            </View>
          ) : null}

          <View style={styles.block}>
            <Text variant="label">Split</Text>
            <View style={styles.splitRow}>
              <Chip
                label="Just me"
                selected={scope.kind === 'personal'}
                onPress={() => pickScope({ kind: 'personal' })}
              />
              {ledger.friendIds.length > 0 && (
                <Chip
                  label="Friends"
                  selected={scope.kind === 'friends'}
                  onPress={() => pickScope({ kind: 'friends' })}
                />
              )}
              <Chip
                label={selectedGroup?.name ?? 'Group'}
                selected={scope.kind === 'group'}
                expanded={choosingGroup}
                accessibilityLabel={
                  selectedGroup ? `Group: ${selectedGroup.name}. Change group` : 'Choose a group'
                }
                onPress={tapGroup}
              />
            </View>
            {choosingGroup && (
              <GroupPicker
                ledger={ledger}
                selectedId={scope.kind === 'group' ? scope.id : null}
                recentId={pickedGroupId ?? lastGroupId}
                onPick={pickGroup}
              />
            )}
          </View>

          {scope.kind !== 'personal' && !choosingGroup && (
            <>
              <SplitPeople
                // A new scope is a new list: its search, order and "Show all" start over.
                key={scope.kind === 'group' ? scope.id : scope.kind}
                me={me}
                recent={recentPeople(ledger.expenses, me)}
                candidates={candidates}
                participants={participants}
                onToggle={toggle}
                nameOf={nameOf}
                mode={mode}
                onModeChange={setMode}
                values={exact}
                onChange={(id, v) => setExact((prev) => ({ ...prev, [id]: v }))}
                split={split}
                fixed={fixed}
                hasAmount={!!amountMinor}
              />

              <View style={styles.block}>
                <Text variant="label">Paid by</Text>
                <View style={styles.chips}>
                  {(scope.kind === 'group' ? candidates : participants).map((id) => (
                    <Chip
                      key={id}
                      label={nameOf(id)}
                      selected={paidBy === id}
                      onPress={() => setPaidBy(id)}
                    />
                  ))}
                </View>
              </View>
            </>
          )}

          {payCode ? (
            <PayWith
              handoff={handoff}
              note={
                recorded
                  ? 'Saved to your tab. Choose an app above, then tap Open.'
                  : 'Saved first, then your app opens.'
              }
            />
          ) : null}

          <View style={styles.block}>
            <Text variant="label">Kind</Text>
            <KindChips
              selected={category}
              money={onMoney ? moneyKinds : []}
              onPick={(k) => {
                if (k === 'gave' || k === 'got') return onMoney?.(k);
                setCategory(k);
                setGuessed(false);
              }}
            />
            {guessed ? (
              <Text variant="meta" color="faint">
                Set from the payment code
              </Text>
            ) : null}
          </View>

          {canRepeat ? (
            <View style={styles.block}>
              <Text variant="label">Repeats</Text>
              <Segmented
                label="Repeats"
                value={repeats}
                onChange={(v) => {
                  setRepeats(v);
                  setRepeatsGuessed(false);
                }}
                options={[
                  { value: 'no', label: 'No' },
                  { value: 'month', label: 'Monthly' },
                  { value: 'year', label: 'Yearly' },
                ]}
              />
              {repeatsGuessed ? (
                <Text variant="meta" color="faint">
                  Looks like a subscription
                </Text>
              ) : repeats !== 'no' ? (
                <Text variant="meta" color="faint">
                  Added for you each {repeats === 'year' ? 'year' : 'month'} from{' '}
                  {shortDay(firstRenewal(dayOf(new Date()), repeats))}. Change it in Subscriptions.
                </Text>
              ) : null}
            </View>
          ) : null}

          {handoff.qr}
        </View>
      </ScrollView>
      <StickyFooter>
        {payCode ? (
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
              <Button
                label={handoff.openLabel}
                onPress={() => amountMinor && void handOff(amountMinor, false)}
                disabled={!amountMinor}
              />
            </FooterPair>
          ) : (
            <FooterPair
              secondary={
                <Button
                  label="Record only"
                  variant="ghost"
                  style={footerSecondary}
                  onPress={() => save(false)}
                  disabled={!canSave || add.isPending}
                />
              }>
              <Button
                label={amountMinor ? `Pay ${money(amountMinor)}` : 'Pay'}
                onPress={() => save(true)}
                disabled={!canSave}
                loading={add.isPending}
              />
            </FooterPair>
          )
        ) : (
          <Button
            label={editing ? 'Save changes' : 'Add expense'}
            onPress={() => save(false)}
            disabled={!canSave}
            loading={add.isPending || edit.isPending}
          />
        )}
      </StickyFooter>
    </>
  );
}

/** "Riya Sharma" and "Riya" are the same person here: one name inside the other. */
function samePayee(a: string, b: string): boolean {
  const x = a.toLowerCase().replace(/[^a-z0-9]/g, '');
  const y = b.toLowerCase().replace(/[^a-z0-9]/g, '');
  if (y.length < 3) return false;
  return x.includes(y) || y.includes(x);
}

/** "0", "" and "250.5" → 0, undefined, 25050. Empty means "work it out for me". */
function parseShare(text: string): number | undefined {
  const t = text.trim();
  if (!t) return undefined;
  if (/^0*\.?0*$/.test(t)) return 0;
  return parseMinor(t) ?? undefined;
}

/**
 * Who's in, and for how much — one list. Tap a person to include them. Equally: every share
 * is worked out. Exact: type the amounts you know; everyone else is filled in automatically
 * from what's left, and the line underneath keeps the arithmetic honest.
 *
 * You and whoever's in come first; then the people you've split with most recently, a few
 * at a time, with the rest behind "Show all". The search looks through everyone.
 */
function SplitPeople({
  candidates,
  participants,
  onToggle,
  nameOf,
  mode,
  onModeChange,
  values,
  onChange,
  split,
  fixed,
  hasAmount,
  me,
  recent,
}: {
  candidates: UserId[];
  participants: UserId[];
  onToggle: (id: UserId) => void;
  nameOf: (id: UserId) => string;
  mode: 'equal' | 'exact';
  onModeChange: (mode: 'equal' | 'exact') => void;
  values: Record<UserId, string>;
  onChange: (id: UserId, value: string) => void;
  split: SplitResult | null;
  fixed: Partial<Record<UserId, number>>;
  hasAmount: boolean;
  me: UserId;
  /** People you've split with, most recent first: the order the rest of the list takes. */
  recent: UserId[];
}) {
  const currency = useCurrency();
  const money = (minor: number) => formatMoney(minor, currency.code);
  const list = usePickList({
    ids: candidates,
    selected: participants,
    keep: [me],
    rank: recent,
    nameOf,
  });
  const canExact = participants.length >= 2;
  const exactMode = canExact && mode === 'exact';
  const autoIds = participants.filter((id) => fixed[id] === undefined);
  const share = (id: UserId) =>
    split?.ok ? split.splits.find((s) => s.userId === id)?.shareMinor : undefined;

  const status =
    participants.length === 0
      ? { text: 'Pick at least one person.', color: 'danger' as const }
      : !hasAmount
        ? { text: 'Enter the total and the shares fill in.', color: 'muted' as const }
        : !split
          ? null
          : !split.ok
            ? split.reason === 'over'
              ? {
                  text: `${money(split.differenceMinor)} more than the total`,
                  color: 'danger' as const,
                }
              : {
                  text: `${money(split.differenceMinor)} still to assign`,
                  color: 'danger' as const,
                }
            : !exactMode
              ? {
                  text:
                    participants.length === 1
                      ? 'Only you so far. Tick the people who share it.'
                      : `Split equally between ${participants.length}`,
                  color: 'muted' as const,
                }
              : autoIds.length === 0
                ? { text: 'Adds up exactly.', color: 'owed' as const }
                : {
                    text: `${money(split.remainderMinor)} left, shared by ${autoIds.map(nameOf).join(', ')}`,
                    color: 'muted' as const,
                  };

  return (
    <View style={styles.block}>
      <View style={styles.splitHeader}>
        <Text variant="label">Between</Text>
        {canExact && (
          <Segmented
            compact
            label="How to split"
            value={mode}
            onChange={onModeChange}
            options={[
              { value: 'equal', label: 'Equally' },
              { value: 'exact', label: 'Exact' },
            ]}
          />
        )}
      </View>
      <PickCard
        search={
          list.searchable
            ? { value: list.query, onChangeText: list.setQuery, placeholder: 'Search people' }
            : undefined
        }>
        {list.rows.length === 0 ? <NoMatch query={list.query} /> : null}
        {list.rows.map((id, i) => {
          const included = participants.includes(id);
          const auto = fixed[id] === undefined;
          const value = included ? share(id) : undefined;
          return (
            <PickRow
              key={id}
              label={nameOf(id)}
              checked={included}
              onPress={() => onToggle(id)}
              divider={i > 0}
              entering={list.entering(id)}
              note={
                exactMode && included && auto && value !== undefined
                  ? 'auto · from what’s left'
                  : undefined
              }
              trailing={
                !included ? null : exactMode ? (
                  <View style={[styles.exactField, !auto && styles.exactFieldSet]}>
                    <Text style={styles.exactSymbol}>{currency.symbol}</Text>
                    <TextInput
                      // Auto shares are real, filled values; typing over one fixes it, clearing
                      // it hands it back to the auto calculation.
                      value={
                        auto
                          ? value !== undefined
                            ? formatDigits(value, currency.code)
                            : ''
                          : (values[id] ?? '')
                      }
                      onChangeText={(t) => onChange(id, t.replace(/[^0-9.]/g, ''))}
                      selectTextOnFocus
                      placeholder="0"
                      placeholderTextColor={Colors.faint}
                      keyboardType="decimal-pad"
                      keyboardAppearance="dark"
                      selectionColor={Colors.rule}
                      maxLength={9}
                      accessibilityLabel={`${nameOf(id)}’s share${auto ? ', worked out automatically' : ''}`}
                      style={[styles.exactInput, auto && styles.exactInputAuto]}
                    />
                  </View>
                ) : (
                  // No total yet: a quiet zero holds the place the share will fill.
                  <Text style={[styles.equalShare, value === undefined && styles.equalShareEmpty]}>
                    {money(value ?? 0)}
                  </Text>
                )
              }
            />
          );
        })}
        {list.hidden > 0 ? (
          <ShowAllRow total={list.total} hidden={list.hidden} onPress={list.expand} />
        ) : null}
      </PickCard>
      {status && (
        <Text variant="meta" color={status.color} style={styles.exactStatus}>
          {status.text}
        </Text>
      )}
    </View>
  );
}

/**
 * Every group, as rows you pick from, opening in place under the split choices. The group
 * used last comes first.
 */
function GroupPicker({
  ledger,
  selectedId,
  recentId,
  onPick,
}: {
  ledger: Ledger;
  selectedId: string | null;
  recentId: string | null;
  onPick: (id: string) => void;
}) {
  const nameOf = (id: UserId) =>
    id === ledger.me.id ? ledger.me.name : (ledger.users[id]?.name ?? '?');
  /** Members as words, you first, so two groups with one name still read apart. */
  const membersOf = (g: Ledger['groups'][number]) => {
    const others = g.memberIds.filter((id) => id !== ledger.me.id).map(nameOf);
    return g.memberIds.includes(ledger.me.id) ? ['You', ...others] : others;
  };
  const [query, setQuery] = useState('');
  const groups = [
    ...ledger.groups.filter((g) => g.id === recentId),
    ...ledger.groups.filter((g) => g.id !== recentId),
  ];
  const shown = groups.filter(
    (g) =>
      g.id === selectedId || matchesQuery([g.name, ...g.memberIds.map(nameOf)].join(' '), query),
  );
  return (
    <Animated.View entering={riseIn(0)} exiting={FadeOut.duration(140)} style={styles.picker}>
      <PickCard
        search={
          ledger.groups.length > 1
            ? { value: query, onChangeText: setQuery, placeholder: 'Search groups or people' }
            : undefined
        }>
        {shown.length === 0 ? <NoMatch query={query} noun="No group" /> : null}
        {shown.map((g, i) => {
          const selected = g.id === selectedId;
          const members = membersOf(g);
          const who = members.length === 1 ? 'Just you' : joinNames(members);
          return (
            <PressableScale
              key={g.id}
              onPress={() => onPick(g.id)}
              accessibilityRole="radio"
              accessibilityState={{ selected }}
              accessibilityLabel={`${g.name}, ${who}`}
              style={[styles.pickRow, i > 0 && styles.pickDivider]}>
              <AvatarStack
                names={g.memberIds.map(nameOf)}
                images={g.memberIds.map((id) => ledger.users[id]?.image)}
                size={24}
              />
              <View style={styles.pickWords}>
                <Text variant="bodyStrong">{g.name}</Text>
                <Text variant="meta" numberOfLines={1}>
                  {who}
                </Text>
              </View>
              {selected && <Icon name="check" size={18} color={Colors.blush} />}
            </PressableScale>
          );
        })}
        <PressableScale
          onPress={() => router.push({ pathname: '/group/new', params: { from: 'expense' } })}
          accessibilityRole="button"
          accessibilityLabel="New group"
          style={[styles.pickRow, ledger.groups.length > 0 && styles.pickDivider]}>
          <View style={styles.newGroup}>
            <Icon name="plus" size={16} color={Colors.muted} />
          </View>
          <View style={styles.pickWords}>
            <Text variant="bodyStrong" color="muted">
              New group
            </Text>
            <Text variant="meta" color="faint">
              Start one, then split this in it
            </Text>
          </View>
        </PressableScale>
      </PickCard>
    </Animated.View>
  );
}

function candidatesFor(scope: Scope, ledger: Ledger): UserId[] {
  if (scope.kind === 'group')
    return (
      (scope.id ? ledger.groups.find((g) => g.id === scope.id)?.memberIds : undefined) ?? [
        ledger.me.id,
      ]
    );
  if (scope.kind === 'friends') return [ledger.me.id, ...ledger.friendIds];
  return [ledger.me.id];
}

function defaultParticipants(scope: Scope, ledger: Ledger, friendId?: string): UserId[] {
  if (scope.kind === 'group') return candidatesFor(scope, ledger);
  if (scope.kind === 'friends' && friendId) return [ledger.me.id, friendId];
  return [ledger.me.id];
}

const styles = StyleSheet.create({
  sheet: { flex: 1, backgroundColor: Colors.ink },
  content: { paddingBottom: Spacing.five },
  body: { padding: Spacing.four, gap: Spacing.four },
  block: { gap: Spacing.two },
  modeBlock: { paddingHorizontal: Spacing.four, paddingBottom: Spacing.two, gap: Spacing.two },
  link: { minHeight: 44, justifyContent: 'center', alignSelf: 'flex-start' },
  linkText: { textDecorationLine: 'underline' },
  payTo: { paddingHorizontal: Spacing.four, paddingTop: Spacing.two, gap: Spacing.one },
  note: {
    padding: Spacing.three,
    borderRadius: Radius.md,
    borderCurve: 'continuous',
    backgroundColor: Colors.surface,
  },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  splitRow: { flexDirection: 'row', gap: Spacing.two },
  picker: { marginTop: Spacing.two },
  pickRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    paddingHorizontal: Spacing.three,
    paddingVertical: 12,
    minHeight: 56,
  },
  pickDivider: { borderTopWidth: StyleSheet.hairlineWidth * 2, borderTopColor: Colors.hairline },
  pickWords: { flex: 1, gap: 2 },
  newGroup: {
    width: 30,
    height: 30,
    borderRadius: 15,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: Colors.faint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  splitHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  equalShare: {
    fontFamily: Fonts.bold,
    fontSize: 18,
    color: Colors.text,
    fontVariant: ['tabular-nums'],
    paddingRight: Spacing.two,
  },
  equalShareEmpty: { color: Colors.faint },
  exactField: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: Colors.ink,
    borderRadius: Radius.sm,
    borderCurve: 'continuous',
    paddingHorizontal: 12,
    width: 138,
    height: 44,
  },
  exactSymbol: { fontFamily: Fonts.semibold, fontSize: 15, color: Colors.faint },
  exactFieldSet: { borderWidth: 1.5, borderColor: Colors.faint },
  exactInput: {
    flex: 1,
    fontFamily: Fonts.bold,
    fontSize: 18,
    color: Colors.text,
    textAlign: 'right',
    fontVariant: ['tabular-nums'],
    padding: 0,
  },
  exactInputAuto: { color: Colors.muted },
  exactStatus: { paddingHorizontal: Spacing.three },
});
