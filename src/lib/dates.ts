export function formatDay(iso: string): string {
  const date = new Date(iso);
  const today = new Date();
  const yesterday = new Date();
  yesterday.setDate(today.getDate() - 1);
  if (date.toDateString() === today.toDateString()) return 'Today';
  if (date.toDateString() === yesterday.toDateString()) return 'Yesterday';
  return date.toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' });
}

export function monthName(date = new Date()): string {
  return date.toLocaleDateString(undefined, { month: 'long' });
}

/** How far through the month we are, 0–1, plus the numbers behind it. */
export function monthProgress(date = new Date()) {
  const days = new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();
  return { day: date.getDate(), days, fraction: date.getDate() / days };
}

/** Groups items by calendar day, newest first, keeping the input order within a day. */
export function groupByDay<T>(items: T[], at: (item: T) => string) {
  const sections: { key: string; title: string; data: T[] }[] = [];
  for (const item of items) {
    const iso = at(item);
    const key = new Date(iso).toDateString();
    const last = sections[sections.length - 1];
    if (last && last.key === key) last.data.push(item);
    else sections.push({ key, title: formatDay(iso), data: [item] });
  }
  return sections;
}
