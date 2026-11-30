import { defineCollection, z } from 'astro:content';
import { file, glob } from 'astro/loaders';
import { parse } from 'yaml';

const posts = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/posts' }),
  schema: z.object({
    title: z.string(),
    description: z.string(),
    pubDate: z.coerce.date(),
    updatedDate: z.coerce.date().optional(),
    image: z.string().optional(),
    externalLink: z.string().optional(),
    tags: z.array(z.string()).default([]),
    draft: z.boolean().default(false),
  }),
});

// Matches "YYYY", "YYYY-MM", or "YYYY-MM-DD", and rejects impossible dates
// like 2024-02-30 that Date would silently roll over.
const partialDate = z
  .string()
  .regex(/^\d{4}(-\d{2}(-\d{2})?)?$/)
  .refine((value) => {
    const [year, month = 1, day = 1] = value.split('-').map(Number);
    const date = new Date(Date.UTC(year, month - 1, day));
    return date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
  }, 'Not a real calendar date');

// Strings only: unquoted values like 2024 or 95742 parse as numbers, and the
// schema rejects them rather than guessing.
const books = defineCollection({
  // Keyed by position so books need no hand-written id: file() would skip an
  // array item without one, or let a duplicate overwrite another, with only a
  // log line.
  loader: file('src/content/books.yaml', {
    parser: (text) =>
      Object.fromEntries(
        (parse(text) as Record<string, unknown>[]).map((book, index) => [
          String(index),
          book,
        ])
      ),
  }),
  schema: z
    .object({
      title: z.string().min(1),
      author: z.string().min(1),
      finished: partialDate.optional(),
      current: z.literal(true).optional(),
      cover: z.string().regex(/^\d+$/).optional(),
    })
    .strict()
    .refine((book) => !(book.finished && book.current), {
      message: 'A book is either current or finished, not both',
    }),
});

export const collections = { posts, books };
