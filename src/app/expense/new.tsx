import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Alert, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import Animated, { FadeOut } from 'react-native-reanimated';

import { useAddExpense, useLedger } from '@/api';
import { AmountInput } from '@/components/amount-input';
import { AvatarStack } from '@/components/avatar';
import { Button } from '@/components/button';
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
import { CATEGORIES, type Category, type Ledger, type UserId, expenseName } from '@/domain/types';
import { CATEGORY_META } from '@/features/ledger/categories';
import { useCurrency } from '@/features/settings/currency';
import { lastGroupSetting, useLastGroupId } from '@/features/settings/last-group';
import { formatDigits, formatMoney, parseMinor } from '@/lib/money';
import { goBack } from '@/lib/navigation';
import { SearchField } from '@/components/search-field';
import { matchesQuery } from '@/lib/search';

type Scope = { kind: 'personal' } | { kind: 'friends' } | { kind: 'group'; id: string };

export default function NewExpenseScreen() {
  const { data: ledger, error, isPending, refetch } = useLedger();

  return (
    <View style={styles.sheet}>
      <SheetHeader title="New expense" />
      {isPending ? (
        <Loading />
      ) : error ? (
        <ErrorState error={error} onRetry={() => void refetch()} />
      ) : (
        <ExpenseForm ledger={ledger} />
      )}
    </View>
  );
}

function ExpenseForm({ ledger }: { ledger: Ledger }) {
  const params = useLocalSearchParams<{ groupId?: string; friendId?: string }>();
  const currency = useCurrency();
  const add = useAddExpense();
  const lastGroupId = useLastGroupId();
  const me = ledger.me.id;

  const initialScope: Scope = params.groupId
    ? { kind: 'group', id: params.groupId }
    : params.friendId
      ? { kind: 'friends' }
      : { kind: 'personal' };

  const [amount, setAmount] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<Category>('food');
  const [scope, setScope] = useState<Scope>(initialScope);
  const [participants, setParticipants] = useState<UserId[]>(() =>
    defaultParticipants(initialScope, ledger, params.friendId),
  );
  const [paidBy, setPaidBy] = useState<UserId>(me);
  const [mode, setMode] = useState<'equal' | 'exact'>('equal');
  const [exact, setExact] = useState<Record<UserId, string>>({});
  const [pickingGroup, setPickingGroup] = useState(false);
  // One group sits beside the other options: the one in play, else the one you used last.
  const [quickGroupId, setQuickGroupId] = useState<string | null>(
    params.groupId ?? lastGroupId ?? ledger.groups[0]?.id ?? null,
  );
  const quickGroup = ledger.groups.find((g) => g.id === quickGroupId) ?? null;

  // A group made from the picker comes back as the last-used group: select it.
  const [seenLastGroupId, setSeenLastGroupId] = useState(lastGroupId);
  if (lastGroupId !== seenLastGroupId) {
    setSeenLastGroupId(lastGroupId);
    if (lastGroupId && ledger.groups.some((g) => g.id === lastGroupId)) {
      setPickingGroup(false);
      chooseScope({ kind: 'group', id: lastGroupId });
    }
  }

  const amountMinor = parseMinor(amount);
  const candidates = candidatesFor(scope, ledger);
  const nameOf = (id: UserId) => (id === me ? 'You' : (ledger.users[id]?.name ?? 'Someone'));
  const money = (minor: number) => formatMoney(minor, currency.code);

  function chooseScope(next: Scope) {
    setScope(next);
    if (next.kind === 'group') setQuickGroupId(next.id);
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

  const save = () => {
    if (!amountMinor) return;
    add.mutate(
      {
        description,
        amountMinor,
        category,
        paidBy,
        participantIds: participants,
        groupId: scope.kind === 'group' ? scope.id : null,
        fixedShares: exactMode ? fixed : undefined,
      },
      {
        onSuccess: () => {
          if (scope.kind === 'group') lastGroupSetting.set(scope.id);
          goBack();
          showToast(`Added ${expenseName(description, category)} · ${money(amountMinor)}`);
        },
        onError: (e) => Alert.alert('Couldn’t add expense', e.message),
      },
    );
  };

  return (
    <>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets
        contentContainerStyle={styles.content}>
        <AmountInput value={amount} onChangeText={setAmount} autoFocus />

        <View style={styles.body}>
          <Field
            label="What for"
            value={description}
            onChangeText={setDescription}
            placeholder={`Optional · ${expenseName('', category)} if left empty`}
            maxLength={60}
            returnKeyType="done"
          />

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
                group={quickGroup}
                selected={scope.kind === 'group' && scope.id === quickGroup?.id}
                open={pickingGroup}
                onSelect={() => quickGroup && chooseScope({ kind: 'group', id: quickGroup.id })}
                onToggle={() => setPickingGroup((open) => !open)}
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
        </View>
      </ScrollView>
      <StickyFooter>
        <Button label="Add expense" onPress={save} disabled={!canSave} loading={add.isPending} />
      </StickyFooter>
    </>
  );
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
 * The group option as one split pill: the name selects your usual group, the chevron opens
 * every group. Without a group yet, the whole pill opens the list.
 */
function GroupChip({
  group,
  selected,
  open,
  onSelect,
  onToggle,
}: {
  group: Ledger['groups'][number] | null;
  selected: boolean;
  open: boolean;
  onSelect: () => void;
  onToggle: () => void;
}) {
  const fg = selected ? Colors.onBlush : Colors.text;
  return (
    <View style={[styles.groupChip, { backgroundColor: selected ? Colors.blush : Colors.surface }]}>
      <PressableScale
        onPress={group ? onSelect : onToggle}
        accessibilityRole="checkbox"
        accessibilityState={{ checked: selected }}
        accessibilityLabel={group ? group.name : 'Choose a group'}
        style={styles.groupName}>
        <Text style={[styles.groupLabel, { color: fg }]} numberOfLines={1}>
          {group ? group.name : 'Group'}
        </Text>
      </PressableScale>
      <View
        style={[
          styles.groupDivider,
          { backgroundColor: selected ? 'rgba(11,9,9,0.18)' : Colors.hairline },
        ]}
      />
      <PressableScale
        onPress={onToggle}
        accessibilityRole="button"
        accessibilityLabel={open ? 'Close group list' : 'Choose another group'}
        hitSlop={4}
        style={styles.groupToggle}>
        <Icon name={open ? 'close' : 'down'} size={16} color={fg} />
      </PressableScale>
    </View>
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
          placeholder="Search groups or people in them"
          raised
        />
      ) : null}
      {shown.length === 0 ? (
        <Text variant="meta" style={styles.noMatch}>
          No group matches “{query.trim()}”.
        </Text>
      ) : null}
      {shown.map((g, i) => {
        const selected = g.id === selectedId;
        return (
          <PressableScale
            key={g.id}
            onPress={() => onPick(g.id)}
            accessibilityRole="radio"
            accessibilityState={{ selected }}
            accessibilityLabel={g.name}
            style={[styles.pickRow, i > 0 && styles.pickDivider]}>
            <AvatarStack
              names={g.memberIds.map(nameOf)}
              images={g.memberIds.map((id) => ledger.users[id]?.image)}
              size={24}
            />
            <View style={styles.pickWords}>
              <Text variant="bodyStrong">{g.name}</Text>
              <Text variant="meta">{g.memberIds.length} people</Text>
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
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  splitRow: { flexDirection: 'row', gap: Spacing.two },
  groupChip: {
    flexShrink: 1,
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 40,
    borderRadius: Radius.pill,
    borderCurve: 'continuous',
  },
  groupName: {
    flexShrink: 1,
    paddingLeft: 14,
    paddingRight: 10,
    minHeight: 40,
    justifyContent: 'center',
  },
  groupLabel: { fontFamily: Fonts.semibold, fontSize: 15, letterSpacing: -0.1 },
  groupDivider: { width: 1, height: 18 },
  groupToggle: { paddingLeft: 8, paddingRight: 12, minHeight: 40, justifyContent: 'center' },
  picker: { backgroundColor: Colors.surface, borderRadius: Radius.md, borderCurve: 'continuous' },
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
