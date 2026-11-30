import type { APIRoute } from 'astro';
import { getBooks, type Book } from '../data/books';

const line = (book: Book) => `- ${book.title}, by ${book.author}`;

export const GET: APIRoute = async () => {
  const { current, groups } = await getBooks();

  const sections = [
    ...(current.length
      ? [`## Currently reading\n\n${current.map(line).join('\n')}`]
      : []),
    ...groups.map(
      (group) => `## ${group.label}\n\n${group.books.map(line).join('\n')}`
    ),
  ];

  const body = `# Reading

Books Diego Castillo is reading now and has read, grouped by the year he finished them.

${sections.join('\n\n')}
`;

  return new Response(body, {
    headers: { 'Content-Type': 'text/markdown; charset=utf-8' },
  });
};
