import { useState, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated from 'react-native-reanimated';

import { Colors, Radius, Spacing } from '@/constants/theme';
import { matchesQuery } from '@/lib/search';

import { Avatar } from './avatar';
import { Icon } from './icon';
import { PressableScale, rowEntering } from './motion';
import { SearchField } from './search-field';
import { Text } from './text';

/**
 * How many unpicked people a picker suggests: the few you split with last. Everyone else is a
 * search away, or behind "Show all".
 */
export const SUGGESTED = 3;

/** From this many people (besides you), a picker opens with a search as its first row. */
export const SEARCH_FROM = 3;

/**
 * The state of a people picker: who shows, in what order, and the search.
 *
 * `keep` (you) comes first, then whoever was picked when the picker opened, then everyone else
 * by `rank` (most recent first), then by name. Past the first `limit` unpicked people the rest
 * wait behind "Show all", unless picked. Ticking a row never moves it: the order only settles again
 * when a search is cleared, so what you picked from a search joins the picked people at the top.
 * A search looks through everyone.
 */
export function usePickList({
  ids,
  selected,
  keep = [],
  rank = [],
  nameOf,
  limit = SUGGESTED,
}: {
  ids: readonly string[];
  selected: readonly string[];
  keep?: readonly string[];
  rank?: readonly string[];
  nameOf: (id: string) => string;
  limit?: number;
}) {
  const [query, setQueryText] = useState('');
  const [expanded, setExpanded] = useState(false);
  const [pinned, setPinned] = useState<readonly string[]>(selected);

  const setQuery = (text: string) => {
    if (!text.trim() && query.trim())
      setPinned((p) => [...p, ...selected.filter((id) => !p.includes(id))]);
    setQueryText(text);
  };

  const order = new Map(rank.map((id, i) => [id, i]));
  const head = [
    ...keep.filter((id) => ids.includes(id)),
    ...pinned.filter((id) => ids.includes(id) && !keep.includes(id)),
  ];
  const rest = ids
    .filter((id) => !head.includes(id))
    .sort(
      (a, b) =>
        (order.get(a) ?? Infinity) - (order.get(b) ?? Infinity) ||
        nameOf(a).localeCompare(nameOf(b)),
    );

  const searching = query.trim().length > 0;
  const suggested = new Set(rest.slice(0, limit));
  // One hidden person isn't worth a "Show all" row: show them.
  const cut = !expanded && rest.length > limit + 1;
  const shownRest = cut ? rest.filter((id) => suggested.has(id) || selected.includes(id)) : rest;
  const rows = searching
    ? [...head, ...rest].filter((id) => matchesQuery(nameOf(id), query))
    : [...head, ...shownRest];

  // Rows that "Show all" brought in rise into place, staggered; nothing else animates.
  const revealed = expanded ? rest.filter((id) => !suggested.has(id)) : [];
  const total = ids.filter((id) => !keep.includes(id)).length;

  return {
    query,
    setQuery,
    searching,
    /** Worth a search row: enough people that the short list can't show them all. */
    searchable: total >= SEARCH_FROM,
    rows,
    /** How many wait behind "Show all" (0 when everyone shows). */
    hidden: searching ? 0 : rest.length - shownRest.length,
    total,
    expand: () => setExpanded(true),
    entering: (id: string) => {
      const i = revealed.indexOf(id);
      return i < 0 ? undefined : rowEntering(i);
    },
  };
}

/** The card a picker's rows sit in, with an optional search as its bare first row. */
export function PickCard({
  search,
  children,
}: {
  search?: { value: string; onChangeText: (v: string) => void; placeholder: string };
  children: ReactNode;
}) {
  return (
    <View style={styles.card}>
      {search ? <SearchField {...search} bare /> : null}
      {children}
    </View>
  );
}

/** The round checkbox at the start of a picker row. */
export function Tick({ on }: { on: boolean }) {
  return (
    <View style={[styles.tick, on && styles.tickOn]}>
      {on && <Icon name="check" size={14} color={Colors.onBlush} />}
    </View>
  );
}

/**
 * One person in a picker: tick, (avatar,) name, and an optional note under it. The tick and the
 * words are the checkbox; `trailing` (a share, an amount field) sits beside it at the right.
 * Unpicked names are quieter, so who's in reads at a glance without saying "not in this".
 */
export function PickRow({
  label,
  checked,
  onPress,
  avatar,
  note,
  trailing,
  divider,
  entering,
}: {
  label: string;
  checked: boolean;
  onPress: () => void;
  avatar?: { name: string; image?: string | null };
  note?: string;
  trailing?: ReactNode;
  /** A hairline above: every row but the first. */
  divider: boolean;
  entering?: ReturnType<typeof rowEntering>;
}) {
  return (
    <Animated.View entering={entering} style={[styles.row, divider && styles.divider]}>
      <PressableScale
        scaleTo={0.98}
        onPress={onPress}
        accessibilityRole="checkbox"
        accessibilityState={{ checked }}
        accessibilityLabel={label}
        style={styles.press}>
        <Tick on={checked} />
        {avatar ? <Avatar name={avatar.name} image={avatar.image} size={28} /> : null}
        <View style={styles.words}>
          <Text variant="bodyStrong" color={checked ? 'text' : 'muted'} numberOfLines={1}>
            {label}
          </Text>
          {note ? (
            <Text variant="meta" color="faint" style={styles.note}>
              {note}
            </Text>
          ) : null}
        </View>
      </PressableScale>
      {trailing}
    </Animated.View>
  );
}

/** The quiet last row of a cut list: "Show all 14 people". It opens the rest in place. */
export function ShowAllRow({
  total,
  hidden,
  noun = 'people',
  onPress,
}: {
  total: number;
  hidden: number;
  noun?: string;
  onPress: () => void;
}) {
  return (
    <PressableScale
      scaleTo={0.98}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`Show all ${total} ${noun}, ${hidden} more`}
      style={[styles.row, styles.divider]}>
      <View style={styles.more}>
        <Icon name="down" size={16} color={Colors.muted} />
      </View>
      <Text variant="bodyStrong" color="muted" style={styles.words}>
        Show all {total} {noun}
      </Text>
    </PressableScale>
  );
}

/** What a search found nothing for, said inside the card. */
export function NoMatch({ query, noun = 'No one' }: { query: string; noun?: string }) {
  return (
    <Text variant="meta" style={styles.noMatch}>
      {noun} matches “{query.trim()}”.
    </Text>
  );
}

const ROW_HEIGHT = 52;

const styles = StyleSheet.create({
  card: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.md,
    borderCurve: 'continuous',
    overflow: 'hidden',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    paddingLeft: Spacing.three,
    paddingRight: Spacing.two,
    minHeight: ROW_HEIGHT,
  },
  press: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    minHeight: ROW_HEIGHT,
  },
  divider: { borderTopWidth: StyleSheet.hairlineWidth * 2, borderTopColor: Colors.hairline },
  words: { flex: 1, gap: 1 },
  note: { fontSize: 12 },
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
  more: { width: 24, alignItems: 'center' },
  noMatch: { padding: Spacing.three },
});
