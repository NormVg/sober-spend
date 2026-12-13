/** Folds case and accents so "zoe" finds "Zoë". */
function fold(text: string): string {
  return text
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .trim();
}

/** Whether a name matches what was typed: every typed word appears somewhere in the name. */
export function matchesQuery(name: string, query: string): boolean {
  const words = fold(query).split(/\s+/).filter(Boolean);
  if (words.length === 0) return true;
  const haystack = fold(name);
  return words.every((w) => haystack.includes(w));
}
