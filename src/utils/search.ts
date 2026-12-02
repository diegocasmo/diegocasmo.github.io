export function searchWords(text: string) {
  return (
    text
      // Drop apostrophes so "dont" finds "Don't".
      .replace(/['’]/g, '')
      .normalize('NFD')
      .replace(/\p{M}/gu, '')
      .toLowerCase()
      .match(/[\p{L}\p{N}]+/gu) ?? []
  );
}

// Swapping two neighbors counts as one edit, so "asimvo" finds Asimov.
function withinOneEdit(a: string, b: string) {
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  while (i < a.length && a[i] === b[i]) i++;
  return (
    a.slice(i + 1) === b.slice(i + 1) ||
    a.slice(i + 1) === b.slice(i) ||
    a.slice(i) === b.slice(i + 1) ||
    (a[i] === b[i + 1] &&
      a[i + 1] === b[i] &&
      a.slice(i + 2) === b.slice(i + 2))
  );
}

// Typo rules follow Meilisearch's defaults: no typos in words under five
// letters, and none in the first letter. Looser rules matched "ryan" to Ayn
// Rand and "lean" to Sean.
function matchesWord(typed: string, word: string) {
  if (word.startsWith(typed)) return true;
  if (typed.length < 5 || typed[0] !== word[0]) return false;
  // The typed word may be unfinished, so compare it with starts of the word
  // one letter shorter, equal, and one longer: "foound" against "found".
  return [-1, 0, 1].some((extra) =>
    withinOneEdit(typed, word.slice(0, typed.length + extra))
  );
}

export function matchesSearch(query: string[], text: string[]) {
  return query.every((typed) => text.some((word) => matchesWord(typed, word)));
}
