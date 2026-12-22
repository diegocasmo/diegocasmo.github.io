import type { ImageMetadata } from 'astro';
import { getCollection, type CollectionEntry } from 'astro:content';
import { parse } from 'yaml';
import source from '../content/books.yaml?raw';

export type Book = CollectionEntry<'books'>['data'];

export interface YearGroup {
  /** Year ("2024") or "undated"; used as the section id and filter value. */
  key: string;
  label: string;
  books: Book[];
}

const covers = import.meta.glob<ImageMetadata>('../assets/covers/*.jpg', {
  eager: true,
  import: 'default',
});

export function coverImage(book: Book) {
  if (!book.cover) return undefined;
  const image = covers[`../assets/covers/${book.cover}.jpg`];
  if (!image) {
    throw new Error(
      `No cover file for "${book.title}" (${book.cover}). Run \`npm run build\` to download it.`
    );
  }
  return image;
}

// file() only logs a YAML syntax error and keeps the previously loaded
// books, so a broken edit would still build. Parsing here fails the build.
function assertMatchesSource(count: number) {
  if ((parse(source) as unknown[]).length !== count) {
    throw new Error(
      'src/content/books.yaml and the books collection differ. Rebuild, or check the file for YAML errors.'
    );
  }
}

/** The only reader of the books collection; a smoke test enforces it. */
export async function getBooks() {
  const entries = await getCollection('books');
  assertMatchesSource(entries.length);
  const books = entries.map((entry) => entry.data);
  const current = books.filter((book) => book.current);
  // Partial ISO dates ("2019-01", "2019-01-18") sort correctly as strings.
  const finished = books
    .filter((book) => book.finished)
    .sort(
      (a, b) =>
        b.finished!.localeCompare(a.finished!) || a.title.localeCompare(b.title)
    );
  // Entry order from getCollection() isn't file order, so sort explicitly.
  const undated = books
    .filter((book) => !book.current && !book.finished)
    .sort((a, b) => a.title.localeCompare(b.title));

  const groups: YearGroup[] = [];
  for (const book of finished) {
    const year = book.finished!.slice(0, 4);
    const group = groups.at(-1);
    if (group?.key === year) group.books.push(book);
    else groups.push({ key: year, label: year, books: [book] });
  }
  if (undated.length) {
    groups.push({ key: 'undated', label: 'Undated', books: undated });
  }

  return { current, groups };
}
