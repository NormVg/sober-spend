import { router, useLocalSearchParams } from 'expo-router';
import { useRef, useState } from 'react';
import { Linking, Platform, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import QRCodeSvg from 'react-native-qrcode-svg';
import Animated, { FadeOut } from 'react-native-reanimated';

import { useAddExpense, useEditExpense, useLedger } from '@/api';
import { AmountInput } from '@/components/amount-input';
import { AvatarStack } from '@/components/avatar';
import { Button } from '@/components/button';
import { showDialog, showError } from '@/components/dialog';
import { Chip } from '@/components/chip';
import { Field } from '@/components/field';
import { Icon } from '@/components/icon';
import { PressableScale, riseIn } from '@/components/motion';
import { ErrorState, Loading } from '@/components/screen';
import { Segmented } from '@/components/segmented';
import { SheetHeader } from '@/components/sheet-header';
import { StickyFooter } from '@/components/sticky-footer';
import { showToast } from '@/components/toast';
import { Text } from '@/components/text';
import { Colors, Fonts, Radius, Spacing } from '@/constants/theme';
import { splitWithFixed, type SplitResult } from '@/domain/balances';
import { evaluateAmount } from '@/domain/amount';
import {
  CATEGORIES,
  type Category,
  type Expense,
  type Ledger,
  type UserId,
  expenseName,
} from '@/domain/types';
import { CATEGORY_META } from '@/features/ledger/categories';
import { useCurrency } from '@/features/settings/currency';
import { lastGroupSetting, useLastGroupId } from '@/features/settings/last-group';
import { useUpiApp, useUpiAppPackage } from '@/features/settings/upi-app';
import {
  isUpiShareAvailable,
  openUpiApp,
  KNOWN_UPI_PACKAGE_IDS,
  shareQrToUpiApp,
} from '@/features/upi/upi-share';
import {
  mccToCategory,
  parseUpiPayload,
  payeeName,
  qrSharePayload,
  upiAppLabel,
  upiAppUri,
  type UpiAppId,
  type UpiPayment,
} from '@/domain/upi';
import { formatDigits, formatMoney, parseMinor } from '@/lib/money';
import { goBack } from '@/lib/navigation';
import { joinNames } from '@/lib/plural';
import { SearchField } from '@/components/search-field';
import { matchesQuery } from '@/lib/search';

type Scope = { kind: 'personal' } | { kind: 'friends' } | { kind: 'group'; id: string };

/** The slice of the QR component ref used to render the payment QR as a PNG. */
type QrImageRef = {
  toDataURL: (callback: (base64: string) => void) => void;
};

export default function NewExpenseScreen() {
  const params = useLocalSearchParams<{ expenseId?: string; code?: string }>();
  const { data: ledger, error, isPending, refetch } = useLedger();
  // The sheet is the form for both: with an expense's id it opens on that expense, ready to change.
  const editing =
    params.expenseId && ledger
      ? (ledger.expenses.find((e) => e.id === params.expenseId) ?? null)
      : null;
  // A scanned payment code prefills the form and adds the handoff to a UPI app; splitting,
  // shares and everything else in the form stay exactly as they are for any expense.
  const payment = !params.expenseId && params.code ? parseUpiPayload(params.code) : null;

  return (
    <View style={styles.sheet}>
      <SheetHeader
        title={params.expenseId ? 'Edit expense' : payment ? 'Pay & record' : 'New expense'}
      />
      {isPending ? (
        <Loading />
      ) : error ? (
        <ErrorState error={error} onRetry={() => void refetch()} />
      ) : (
        <ExpenseForm ledger={ledger} editing={editing} payment={payment} />
      )}
    </View>
  );
}

function ExpenseForm({
  ledger,
  editing,
  payment,
}: {
  ledger: Ledger;
  editing: Expense | null;
  payment: UpiPayment | null;
}) {
  const params = useLocalSearchParams<{ groupId?: string; friendId?: string }>();
  const currency = useCurrency();
  const add = useAddExpense();
  const edit = useEditExpense();
  const lastGroupId = useLastGroupId();
  const upiApp = useUpiApp();
  const installedApp = useUpiAppPackage();
  const qrRef = useRef<QrImageRef | null>(null);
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

  const [amount, setAmount] = useState(
    editing
      ? String(editing.amountMinor / 100)
      : payment?.amountMinor
        ? String(payment.amountMinor / 100)
        : '',
  );
  const [description, setDescription] = useState(
    editing?.description ?? (payment ? payeeName(payment).slice(0, 60) : ''),
  );
  const [category, setCategory] = useState<Category>(
    editing?.category ?? (payment ? (mccToCategory(payment.mcc) ?? 'other') : 'food'),
  );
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
  const selectedGroup =
    scope.kind === 'group' ? (ledger.groups.find((g) => g.id === scope.id) ?? null) : null;

  // A group made from the picker comes back as the last-used group: select it.
  const [seenLastGroupId, setSeenLastGroupId] = useState(lastGroupId);
  if (lastGroupId !== seenLastGroupId) {
    setSeenLastGroupId(lastGroupId);
    if (lastGroupId && ledger.groups.some((g) => g.id === lastGroupId)) {
      setPickingGroup(false);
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

  const canSave = !!amountMinor && participants.length > 0 && !!split?.ok;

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

  // What “Pay with” shows: the installed app chosen for the QR image on Android,
  // otherwise the deep-link app from the picker.
  const androidShare = Platform.OS === 'android' && isUpiShareAvailable;
  const payAppId: UpiAppId =
    androidShare && installedApp
      ? (KNOWN_UPI_PACKAGE_IDS[installedApp.packageName] ?? 'any')
      : upiApp;
  const payAppLabelText = androidShare && installedApp ? installedApp.label : upiAppLabel(upiApp);

  /**
   * Android first tries the QR-image workaround: UPI apps refuse third-party
   * `upi://` payment links, but accept a QR PNG sent straight to them and read
   * it like a scanned code. iOS (and builds without the native module) keep
   * the deep-link handoff. The row is already saved when this runs.
   */
  const handOff = async (code: UpiPayment, minor: number, announce: boolean) => {
    if (Platform.OS === 'android' && isUpiShareAvailable) {
      if (!installedApp) {
        setRecorded(true);
        showDialog({
          title: 'Choose a payment app',
          message: 'Your expense is saved. Choose an app under Pay with, then tap Open to pay.',
          actions: [
            { label: 'Choose app', kind: 'primary', onPress: () => router.push('/payment-app') },
            { label: 'Later', kind: 'cancel' },
          ],
        });
        return;
      }
      const sent = await new Promise<boolean>((resolve) => {
        if (!qrRef.current) {
          resolve(false);
          return;
        }
        qrRef.current.toDataURL((base64) => {
          shareQrToUpiApp(base64, installedApp.packageName)
            .then(() => resolve(true))
            .catch(() => resolve(false));
        });
      });
      if (!sent) {
        // That app won't take a QR image (BHIM, for one). The expense is saved, so the
        // person scans the code in the app themselves; open it for them.
        const { label, packageName } = installedApp;
        const finish = () => {
          goBack();
          if (announce) showToast(`Added ${expenseName(description, category)} · ${money(minor)}`);
        };
        showDialog({
          title: `Scan in ${label} to pay`,
          message: `${label} doesn’t accept payment codes from other apps. Your expense is saved — open ${label} and scan the same code there.`,
          actions: [
            {
              label: `Open ${label}`,
              kind: 'primary',
              onPress: () => {
                void openUpiApp(packageName).then((opened) => {
                  if (!opened) {
                    showError(
                      `Couldn’t open ${label}`,
                      `Open ${label} from your home screen and scan the code there.`,
                    );
                  }
                  finish();
                });
              },
            },
            { label: 'Not now', kind: 'cancel', onPress: finish },
          ],
        });
        return;
      }
      goBack();
      if (announce) showToast(`Added ${expenseName(description, category)} · ${money(minor)}`);
      return;
    }

    try {
      await Linking.openURL(upiAppUri(upiApp, code, minor));
    } catch {
      // The app isn't here. Nothing is lost: stay so another app can be picked.
      setRecorded(true);
      showError(
        upiApp === 'any' ? 'No UPI app found' : `${upiAppLabel(upiApp)} isn’t installed`,
        'Your expense is saved. Choose another app under Pay with, then tap Open to pay.',
      );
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
            if (scope.kind === 'group') lastGroupSetting.set(scope.id);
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
        if (scope.kind === 'group') lastGroupSetting.set(scope.id);
        if (thenPay && payCode) {
          // Recorded first: whether or not the app opens, the spend belongs in the tab.
          void handOff(payCode, amountMinor, true);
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
        {payCode ? (
          <View style={styles.payTo}>
            <Text variant="meta" color="faint">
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
                onPress={() => chooseScope({ kind: 'personal' })}
              />
              {ledger.friendIds.length > 0 && (
                <Chip
                  label="Friends"
                  selected={scope.kind === 'friends'}
                  onPress={() => chooseScope({ kind: 'friends' })}
                />
              )}
              <GroupChip
                name={selectedGroup?.name ?? null}
                selected={scope.kind === 'group'}
                open={pickingGroup}
                onPress={() => setPickingGroup((open) => !open)}
              />
            </View>
            {pickingGroup && (
              <GroupPicker
                ledger={ledger}
                selectedId={scope.kind === 'group' ? scope.id : null}
                onPick={(id) => {
                  chooseScope({ kind: 'group', id });
                  setPickingGroup(false);
                }}
              />
            )}
          </View>

          {scope.kind !== 'personal' && (
            <>
              <SplitPeople
                me={me}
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
            <View style={styles.block}>
              <Text variant="label">Pay with</Text>
              <PressableScale
                onPress={() => router.push('/payment-app')}
                accessibilityRole="button"
                accessibilityLabel={`Payment app: ${payAppLabelText}. Change app.`}
                style={styles.appChoice}>
                <View style={styles.appChoiceMark}>
                  {payAppId === 'gpay' ? (
                    <Icon name="google" size={20} color={Colors.text} />
                  ) : payAppId === 'any' ? (
                    <Icon name="wallet" size={20} color={Colors.text} />
                  ) : (
                    <Text variant="bodyStrong">{payAppId === 'phonepe' ? 'Pe' : 'P'}</Text>
                  )}
                </View>
                <View style={styles.appChoiceWords}>
                  <Text variant="bodyStrong" numberOfLines={1}>
                    {androidShare && !installedApp ? 'Choose a payment app' : payAppLabelText}
                  </Text>
                  <Text variant="meta" color="faint" numberOfLines={1}>
                    {androidShare
                      ? installedApp
                        ? 'Gets the payment QR'
                        : 'From the apps on this phone'
                      : payAppId === 'any'
                        ? 'Opens a UPI app'
                        : 'Opens the app'}
                  </Text>
                </View>
                <Icon name="forward" size={16} color={Colors.faint} />
              </PressableScale>
              <Text variant="meta" color="faint">
                {recorded
                  ? 'Saved to your tab. Choose an app above, then tap Open.'
                  : 'The expense saves first. Then your chosen app opens.'}
              </Text>
            </View>
          ) : null}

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

          {/* Off-screen QR rendered to the PNG handed to the chosen UPI app on Android. */}
          {payCode && androidShare ? (
            <View style={styles.hiddenQr} pointerEvents="none">
              <QRCodeSvg
                value={qrSharePayload(payCode, amountMinor)}
                size={700}
                quietZone={40}
                backgroundColor="#ffffff"
                color="#000000"
                getRef={(c: unknown) => {
                  qrRef.current = c as QrImageRef | null;
                }}
              />
            </View>
          ) : null}
        </View>
      </ScrollView>
      <StickyFooter>
        {payCode ? (
          recorded ? (
            <>
              <Button
                label={
                  androidShare && installedApp
                    ? `Open ${installedApp.label}`
                    : upiApp === 'any'
                      ? 'Open UPI app'
                      : `Open ${upiAppLabel(upiApp)}`
                }
                onPress={() => amountMinor && void handOff(payCode, amountMinor, false)}
                disabled={!amountMinor}
              />
              <Button label="Done" variant="secondary" onPress={() => goBack()} />
            </>
          ) : (
            <>
              <Button
                label={amountMinor ? `Pay ${money(amountMinor)}` : 'Pay'}
                onPress={() => save(true)}
                disabled={!canSave}
                loading={add.isPending}
              />
              <Button
                label="Just record it"
                variant="secondary"
                onPress={() => save(false)}
                disabled={!canSave || add.isPending}
              />
            </>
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
}) {
  const [query, setQuery] = useState('');
  const currency = useCurrency();
  const money = (minor: number) => formatMoney(minor, currency.code);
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
                  text: `Split equally, ${participants.length} ${participants.length === 1 ? 'person' : 'ways'}`,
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
      <View style={styles.exact}>
        {candidates.length > 3 ? (
          <SearchField value={query} onChangeText={setQuery} placeholder="Search people" raised />
        ) : null}
        {candidates
          .filter((id) => id === me || participants.includes(id) || matchesQuery(nameOf(id), query))
          .map((id, i) => {
            const included = participants.includes(id);
            const auto = fixed[id] === undefined;
            const value = included ? share(id) : undefined;
            return (
              <View key={id} style={[styles.exactRow, i > 0 && styles.pickDivider]}>
                <PressableScale
                  onPress={() => onToggle(id)}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: included }}
                  accessibilityLabel={nameOf(id)}
                  style={styles.person}>
                  <View style={[styles.tick, included && styles.tickOn]}>
                    {included && <Icon name="check" size={14} color={Colors.onBlush} />}
                  </View>
                  <View style={styles.exactName}>
                    <Text
                      variant="bodyStrong"
                      color={included ? 'text' : 'faint'}
                      numberOfLines={1}>
                      {nameOf(id)}
                    </Text>
                    {exactMode && included && auto && value !== undefined ? (
                      <Text variant="meta" color="faint" style={styles.autoNote}>
                        auto · from what’s left
                      </Text>
                    ) : null}
                  </View>
                </PressableScale>

                {!included ? (
                  <Text style={styles.outText}>not in this</Text>
                ) : exactMode ? (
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
                      placeholder="—"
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
                  <Text style={styles.equalShare}>{value !== undefined ? money(value) : '—'}</Text>
                )}
              </View>
            );
          })}
        {status && (
          <Text variant="meta" color={status.color} style={styles.exactStatus}>
            {status.text}
          </Text>
        )}
      </View>
    </View>
  );
}

/**
 * The group option: one pill that opens the list, wearing the chosen group's name.
 * Closed it reads "Group"; open, the chevron turns over.
 */
function GroupChip({
  name,
  selected,
  open,
  onPress,
}: {
  name: string | null;
  selected: boolean;
  open: boolean;
  onPress: () => void;
}) {
  const fg = selected ? Colors.onBlush : Colors.text;
  return (
    <PressableScale
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ expanded: open, selected }}
      accessibilityLabel={name ? `${name}, choose a group` : 'Choose a group'}
      style={[styles.groupChip, selected && styles.groupChipOn]}>
      <Text style={[styles.groupLabel, { color: fg }]} numberOfLines={1}>
        {name ?? 'Group'}
      </Text>
      <View style={{ transform: [{ rotate: open ? '180deg' : '0deg' }] }}>
        <Icon name="down" size={16} color={fg} />
      </View>
    </PressableScale>
  );
}

/** Every group, as rows you pick from, opening in place under the split choices. */
function GroupPicker({
  ledger,
  selectedId,
  onPick,
}: {
  ledger: Ledger;
  selectedId: string | null;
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
  const shown = ledger.groups.filter(
    (g) =>
      g.id === selectedId || matchesQuery([g.name, ...g.memberIds.map(nameOf)].join(' '), query),
  );
  return (
    <Animated.View entering={riseIn(0)} exiting={FadeOut.duration(140)} style={styles.picker}>
      {ledger.groups.length > 1 ? (
        <SearchField
          value={query}
          onChangeText={setQuery}
          placeholder="Search groups or people"
          bare
        />
      ) : null}
      {shown.length === 0 ? (
        <Text variant="meta" style={styles.noMatch}>
          No group matches “{query.trim()}”.
        </Text>
      ) : null}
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
    </Animated.View>
  );
}

function candidatesFor(scope: Scope, ledger: Ledger): UserId[] {
  if (scope.kind === 'group')
    return ledger.groups.find((g) => g.id === scope.id)?.memberIds ?? [ledger.me.id];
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
  content: { paddingBottom: Spacing.four },
  body: { padding: Spacing.four, gap: Spacing.four },
  block: { gap: Spacing.two },
  payWithHeading: { gap: Spacing.one, marginBottom: Spacing.one },
  appChoice: {
    minHeight: 68,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    paddingHorizontal: Spacing.three,
    borderRadius: Radius.md,
    borderCurve: 'continuous',
    backgroundColor: Colors.surface,
  },
  appChoiceMark: {
    width: 38,
    height: 38,
    borderRadius: 19,
    borderCurve: 'continuous',
    backgroundColor: Colors.surfaceHigh,
    alignItems: 'center',
    justifyContent: 'center',
  },
  appChoiceWords: { flex: 1, gap: 2 },
  hiddenQr: { position: 'absolute', left: -9999, top: 0, opacity: 0 },
  payTo: { paddingHorizontal: Spacing.four, paddingTop: Spacing.two },
  note: {
    padding: Spacing.three,
    borderRadius: Radius.md,
    borderCurve: 'continuous',
    backgroundColor: Colors.surface,
  },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  splitRow: { flexDirection: 'row', gap: Spacing.two },
  groupChip: {
    flexShrink: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minHeight: 40,
    paddingLeft: 14,
    paddingRight: 12,
    borderRadius: Radius.pill,
    borderCurve: 'continuous',
    backgroundColor: Colors.surface,
  },
  groupChipOn: { backgroundColor: Colors.blush },
  groupLabel: { fontFamily: Fonts.semibold, fontSize: 15, letterSpacing: -0.1 },
  picker: {
    marginTop: Spacing.two,
    backgroundColor: Colors.surface,
    borderRadius: Radius.md,
    borderCurve: 'continuous',
    overflow: 'hidden',
  },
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
  noMatch: { padding: Spacing.three },
  exact: { backgroundColor: Colors.surface, borderRadius: Radius.md, borderCurve: 'continuous' },
  exactRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    paddingLeft: Spacing.three,
    paddingRight: Spacing.two,
    minHeight: 60,
  },
  exactName: { flex: 1, gap: 1 },
  autoNote: { fontSize: 12 },
  splitHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  person: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    minHeight: 56,
  },
  tick: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: Colors.faint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tickOn: { backgroundColor: Colors.blush, borderColor: Colors.blush },
  outText: {
    fontFamily: Fonts.medium,
    fontSize: 13,
    color: Colors.faint,
    paddingRight: Spacing.two,
  },
  equalShare: {
    fontFamily: Fonts.bold,
    fontSize: 18,
    color: Colors.text,
    fontVariant: ['tabular-nums'],
    paddingRight: Spacing.two,
  },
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
  exactStatus: { paddingHorizontal: Spacing.three, paddingVertical: 12 },
});
