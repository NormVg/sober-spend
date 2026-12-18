import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ScrollView, SectionList, StyleSheet, View } from 'react-native';

import { useLedger } from '@/api';
import { Button } from '@/components/button';
import { Chip } from '@/components/chip';
import { RangeCalendarModal, rangeWords } from '@/components/range-calendar';
import { Refresh } from '@/components/refresh';
import { EmptyState, ErrorState, Loading } from '@/components/screen';
import { SearchField } from '@/components/search-field';
import { SectionLabel } from '@/components/section-label';
import { SheetHeader } from '@/components/sheet-header';
import { Text } from '@/components/text';
import { Colors, Spacing } from '@/constants/theme';
import { shareOf } from '@/domain/balances';
import {
  parseDayKey,
  presetRange,
  queryExpenses,
  type DayRange,
  type RangePreset,
} from '@/domain/expense-query';
import { CATEGORIES, type Category } from '@/domain/types';
import { CATEGORY_META } from '@/features/ledger/categories';
import { ExpenseRow } from '@/features/ledger/expense-row';
import { useCurrency } from '@/features/settings/currency';
import { groupByDay } from '@/lib/dates';
import { formatMoney } from '@/lib/money';

/** How many more rows "Load more" reveals. */
const PAGE = 50;

type Range = RangePreset | 'custom';

const PRESETS: { value: RangePreset; label: string }[] = [
  { value: 'month', label: 'This month' },
  { value: 'last', label: 'Last month' },
  { value: 'three', label: 'Last 3 months' },
  { value: 'all', label: 'All time' },
];

/**
 * All expenses: the full history, newest first, by day. Filter by a date range (presets or
 * exact days), kind, person, group and words; the line above the list sums your share of what
 * matches. Opened with `?person=`, `?group=` or `?from=&to=` (YYYY-MM-DD) to start filtered.
 *
 * The list is virtualised and reveals 50 rows at a time. The ledger itself arrives whole
 * (balances need every expense), so paging here is over what's already on the device.
 */
export default function ExpensesScreen() {
  const currency = useCurrency();
  const { data: ledger, error, isPending, refetch } = useLedger();
  const params = useLocalSearchParams<{
    person?: string;
    group?: string;
    from?: string;
    to?: string;
  }>();

  const [range, setRange] = useState<Range>(() =>
    params.from || params.to ? 'custom' : params.person || params.group ? 'all' : 'month',
  );
  const [custom, setCustom] = useState<DayRange>(() => ({
    from: parseDayKey(params.from),
    to: parseDayKey(params.to),
  }));
  const [picking, setPicking] = useState(false);
  const [kinds, setKinds] = useState<Category[]>([]);
  const [personId, setPersonId] = useState<string | null>(params.person ?? null);
  const [groupId, setGroupId] = useState<string | null>(params.group ?? null);
  const [opened, setOpened] = useState<'person' | 'group' | null>(null);
  const [text, setText] = useState('');

  const filter = {
    range: range === 'custom' ? custom : presetRange(range, new Date()),
    categories: kinds,
    personId,
    groupId,
    text,
  };
  // A new filter starts again from the first page.
  const filterKey = JSON.stringify(filter);
  const [paging, setPaging] = useState({ key: filterKey, limit: PAGE });
  const limit = paging.key === filterKey ? paging.limit : PAGE;

  if (isPending)
    return (
      <View style={styles.sheet}>
        <SheetHeader title="All expenses" />
        <Loading />
      </View>
    );
  if (error)
    return (
      <View style={styles.sheet}>
        <SheetHeader title="All expenses" />
        <ErrorState error={error} onRetry={() => void refetch()} />
      </View>
    );

  const me = ledger.me.id;
  const page = queryExpenses(me, ledger.expenses, filter, limit);
  const now = new Date();
  const sections = groupByDay(page.items, (e) => e.createdAt).map((s) => {
    const at = new Date(s.data[0]?.createdAt ?? now);
    // Day labels leave the year out; older years need it.
    return at.getFullYear() === now.getFullYear()
      ? s
      : { ...s, title: `${s.title} ${at.getFullYear()}` };
  });

  const people = ledger.friendIds
    .map((id) => ({ id, name: ledger.users[id]?.name ?? 'Someone' }))
    .sort((a, b) => a.name.localeCompare(b.name));
  const personName = personId ? (ledger.users[personId]?.name ?? 'Someone') : null;
  const groupName = groupId ? (ledger.groups.find((g) => g.id === groupId)?.name ?? 'Group') : null;
  const filtered = kinds.length > 0 || !!personId || !!groupId || text.trim().length > 0;

  const clearFilters = () => {
    setRange('all');
    setPicking(false);
    setKinds([]);
    setPersonId(null);
    setGroupId(null);
    setOpened(null);
    setText('');
  };
  const toggleKind = (c: Category) =>
    setKinds((k) => (k.includes(c) ? k.filter((x) => x !== c) : [...k, c]));
  const nextCount = Math.min(PAGE, page.total - page.items.length);

  const controls = (
    <View style={styles.controls}>
      <SearchField value={text} onChangeText={setText} placeholder="Search expenses" />

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.chips}>
        {PRESETS.map((p) => (
          <Chip
            key={p.value}
            label={p.label}
            selected={range === p.value}
            onPress={() => {
              setRange(p.value);
              setPicking(false);
            }}
          />
        ))}
        <Chip
          label={range === 'custom' && (custom.from || custom.to) ? rangeWords(custom) : 'Custom'}
          accessibilityLabel={`Custom dates${range === 'custom' ? `, ${rangeWords(custom)}` : ''}`}
          selected={range === 'custom'}
          expanded={picking}
          onPress={() => setPicking((p) => !p)}
        />
      </ScrollView>
      <RangeCalendarModal
        visible={picking}
        initial={range === 'custom' ? custom : presetRange(range, now)}
        max={now}
        onClose={() => setPicking(false)}
        onApply={(r) => {
          setCustom(r);
          setRange('custom');
          setPicking(false);
        }}
      />

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.chips}>
        {people.length > 0 ? (
          <Chip
            label={personName ?? 'Person'}
            accessibilityLabel={personName ? `Person: ${personName}` : 'Filter by person'}
            selected={!!personId}
            expanded={opened === 'person'}
            onPress={() => setOpened((o) => (o === 'person' ? null : 'person'))}
          />
        ) : null}
        {ledger.groups.length > 0 ? (
          <Chip
            label={groupName ?? 'Group'}
            accessibilityLabel={groupName ? `Group: ${groupName}` : 'Filter by group'}
            selected={!!groupId}
            expanded={opened === 'group'}
            onPress={() => setOpened((o) => (o === 'group' ? null : 'group'))}
          />
        ) : null}
        {CATEGORIES.map((c) => {
          const meta = CATEGORY_META[c];
          const on = kinds.includes(c);
          return (
            <Chip
              key={c}
              label={meta.label}
              icon={meta.icon}
              tag={meta.color}
              selected={on}
              role="button"
              accessibilityLabel={`${meta.label}${on ? ', selected' : ''}`}
              onPress={() => toggleKind(c)}
            />
          );
        })}
      </ScrollView>

      {opened === 'person' ? (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chips}>
          <Chip
            label="Anyone"
            selected={!personId}
            onPress={() => {
              setPersonId(null);
              setOpened(null);
            }}
          />
          {people.map((p) => (
            <Chip
              key={p.id}
              label={p.name}
              selected={personId === p.id}
              onPress={() => {
                setPersonId(p.id);
                setOpened(null);
              }}
            />
          ))}
        </ScrollView>
      ) : null}
      {opened === 'group' ? (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chips}>
          <Chip
            label="Any group"
            selected={!groupId}
            onPress={() => {
              setGroupId(null);
              setOpened(null);
            }}
          />
          {ledger.groups.map((g) => (
            <Chip
              key={g.id}
              label={g.name}
              selected={groupId === g.id}
              onPress={() => {
                setGroupId(g.id);
                setOpened(null);
              }}
            />
          ))}
        </ScrollView>
      ) : null}

      {page.total > 0 ? (
        <SectionLabel aside={`yours ${formatMoney(page.shareMinor, currency.code)}`}>
          {`${page.total} ${page.total === 1 ? 'expense' : 'expenses'}`}
        </SectionLabel>
      ) : null}
    </View>
  );

  return (
    <View style={styles.sheet}>
      <SheetHeader title="All expenses" />
      <SectionList
        style={styles.list}
        sections={sections}
        keyExtractor={(e) => e.id}
        stickySectionHeadersEnabled={false}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        initialNumToRender={12}
        maxToRenderPerBatch={10}
        windowSize={7}
        refreshControl={<Refresh onRefresh={refetch} />}
        contentContainerStyle={styles.content}
        ListHeaderComponent={controls}
        renderSectionHeader={({ section }) => (
          <SectionLabel
            aside={`yours ${formatMoney(
              section.data.reduce((sum, e) => sum + shareOf(e, me), 0),
              currency.code,
            )}`}>
            {section.title}
          </SectionLabel>
        )}
        renderItem={({ item, index }) => (
          <ExpenseRow expense={item} ledger={ledger} index={index} />
        )}
        ListFooterComponent={
          page.hasMore ? (
            <View style={styles.more}>
              <Button
                label={`Load ${nextCount} more`}
                variant="secondary"
                onPress={() => setPaging({ key: filterKey, limit: limit + PAGE })}
              />
              <Text variant="meta" color="faint" style={styles.center}>
                {page.items.length} of {page.total} shown
              </Text>
            </View>
          ) : undefined
        }
        ListEmptyComponent={
          ledger.expenses.length === 0 ? (
            <EmptyState
              title="No expenses yet"
              body="Scan a QR to pay and record it, or add an expense yourself."
              primary={{
                label: 'Scan to pay or split',
                icon: 'scan',
                onPress: () => router.replace('/scan'),
              }}
              secondary={{
                label: 'Add an expense',
                icon: 'plus',
                onPress: () => router.replace('/expense/new'),
              }}
            />
          ) : (
            <EmptyState
              title={filtered ? 'No expenses match' : 'No expenses in this range'}
              body={
                filtered
                  ? 'Nothing here fits these filters. Clear them to see everything.'
                  : 'Pick a wider range, or see all time.'
              }
              primary={{ label: 'Clear filters', icon: 'reset', onPress: clearFilters }}
            />
          )
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  sheet: { flex: 1, backgroundColor: Colors.ink },
  list: { flex: 1 },
  content: { flexGrow: 1, paddingBottom: Spacing.six },
  controls: { gap: Spacing.two },
  chips: { gap: Spacing.two, paddingHorizontal: Spacing.four },
  more: { gap: Spacing.two, paddingHorizontal: Spacing.four, paddingTop: Spacing.four },
  center: { textAlign: 'center' },
});
