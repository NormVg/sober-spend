import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Colors, Fonts, Radius, Spacing } from '@/constants/theme';
import { startOfDay, type DayRange } from '@/domain/expense-query';

import { Button } from './button';
import { Icon } from './icon';
import { Text } from './text';

const WEEKDAYS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

/** "3 Dec", or "3 Dec 2025" outside this year. */
export function shortDay(date: Date, now = new Date()): string {
  return date.toLocaleDateString(undefined, {
    day: 'numeric',
    month: 'short',
    ...(date.getFullYear() === now.getFullYear() ? {} : { year: 'numeric' }),
  });
}

/** A day range in a few words: "3 Dec – 18 Dec", or "3 Dec" for one day. */
export function rangeWords(range: DayRange): string {
  const { from, to } = range;
  if (!from && !to) return 'All time';
  if (from && to && from.getTime() === to.getTime()) return shortDay(from);
  if (from && to) return `${shortDay(from)} – ${shortDay(to)}`;
  return from ? `From ${shortDay(from)}` : `Until ${shortDay(to as Date)}`;
}

/**
 * A precise from–to picker: one month at a time, tap the first day, then the last. A second tap
 * before the first starts again from there, so "from" is never after "to". Days after `max`
 * (today) are faint and can't be picked. Chosen days are blush.
 */
export function RangeCalendar({
  initial,
  max,
  onApply,
}: {
  initial: DayRange;
  max: Date;
  onApply: (range: { from: Date; to: Date }) => void;
}) {
  const last = startOfDay(max);
  const [from, setFrom] = useState<Date | null>(initial.from);
  const [to, setTo] = useState<Date | null>(initial.to);
  const shownFirst = initial.to ?? initial.from ?? last;
  const [month, setMonth] = useState(
    () => new Date(shownFirst.getFullYear(), shownFirst.getMonth(), 1),
  );

  const pick = (day: Date) => {
    if (from && !to && day.getTime() >= from.getTime()) setTo(day);
    else {
      setFrom(day);
      setTo(null);
    }
  };

  const year = month.getFullYear();
  const m = month.getMonth();
  const lead = month.getDay();
  const days = new Date(year, m + 1, 0).getDate();
  const cells: (Date | null)[] = [
    ...Array.from({ length: lead }, () => null),
    ...Array.from({ length: days }, (_, i) => new Date(year, m, i + 1)),
  ];
  while (cells.length % 7 !== 0) cells.push(null);
  const canGoForward = new Date(year, m + 1, 1).getTime() <= last.getTime();

  const end = to ?? from;
  const inRange = (d: Date) =>
    !!from && !!end && d.getTime() >= from.getTime() && d.getTime() <= end.getTime();
  const title = month.toLocaleDateString(undefined, {
    month: 'long',
    ...(year === max.getFullYear() ? {} : { year: 'numeric' }),
  });

  return (
    <View style={styles.card}>
      <View style={styles.head}>
        <Step
          icon="back"
          label="Previous month"
          onPress={() => setMonth(new Date(year, m - 1, 1))}
        />
        <Text variant="bodyStrong" accessibilityRole="header">
          {title}
        </Text>
        <Step
          icon="forward"
          label="Next month"
          disabled={!canGoForward}
          onPress={() => setMonth(new Date(year, m + 1, 1))}
        />
      </View>

      <View style={styles.grid}>
        {WEEKDAYS.map((w, i) => (
          <View key={i} style={styles.cell} accessible={false}>
            <Text variant="label" color="faint">
              {w}
            </Text>
          </View>
        ))}
        {cells.map((d, i) => {
          if (!d) return <View key={`blank-${i}`} style={styles.cell} />;
          const future = d.getTime() > last.getTime();
          const selected = inRange(d);
          // With a range chosen, the days around it step back; days to come can't be picked.
          const color = selected
            ? Colors.onBlush
            : future
              ? Colors.faint
              : from && to
                ? Colors.muted
                : Colors.text;
          return (
            <Pressable
              key={d.getTime()}
              disabled={future}
              onPress={() => pick(d)}
              accessibilityRole="button"
              accessibilityLabel={d.toLocaleDateString(undefined, {
                weekday: 'long',
                day: 'numeric',
                month: 'long',
              })}
              accessibilityState={{ selected, disabled: future }}
              style={styles.cell}>
              {({ pressed }) => (
                <View
                  style={[
                    styles.day,
                    selected && styles.selected,
                    pressed && !selected && styles.pressed,
                  ]}>
                  <Text style={[styles.dayText, { color }]}>{d.getDate()}</Text>
                </View>
              )}
            </Pressable>
          );
        })}
      </View>

      <Text variant="meta" color={from ? 'text' : 'muted'} style={styles.hint}>
        {!from
          ? 'Tap the first day'
          : !to
            ? `From ${shortDay(from)}: tap the last day`
            : rangeWords({ from, to })}
      </Text>
      <Button
        label={from && !to ? `Show ${shortDay(from)}` : 'Show these days'}
        variant="secondary"
        disabled={!from}
        onPress={() => {
          if (from) onApply({ from, to: to ?? from });
        }}
      />
    </View>
  );
}

function Step({
  icon,
  label,
  disabled = false,
  onPress,
}: {
  icon: 'back' | 'forward';
  label: string;
  disabled?: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      hitSlop={4}
      style={styles.stepHit}>
      {({ pressed }) => (
        <View style={[styles.stepWell, pressed && styles.pressed]}>
          <Icon name={icon} size={18} color={disabled ? Colors.faint : Colors.text} />
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    marginHorizontal: Spacing.four,
    marginTop: Spacing.two,
    padding: Spacing.three,
    gap: Spacing.three,
    borderRadius: Radius.lg,
    borderCurve: 'continuous',
    backgroundColor: Colors.surface,
  },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  cell: { width: `${100 / 7}%`, height: 44, alignItems: 'center', justifyContent: 'center' },
  day: {
    width: 40,
    height: 40,
    borderRadius: Radius.sm,
    borderCurve: 'continuous',
    alignItems: 'center',
    justifyContent: 'center',
  },
  selected: { backgroundColor: Colors.blush },
  pressed: { backgroundColor: Colors.surfaceHigh, transform: [{ scale: 0.97 }] },
  dayText: { fontFamily: Fonts.semibold, fontSize: 15, fontVariant: ['tabular-nums'] },
  hint: { textAlign: 'center' },
  stepHit: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  stepWell: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderCurve: 'continuous',
    backgroundColor: Colors.surfaceHigh,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
