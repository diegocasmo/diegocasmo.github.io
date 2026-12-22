import { mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { setTimeout as sleep } from 'node:timers/promises';
import { parse } from 'yaml';

const booksFile = new URL('../src/content/books.yaml', import.meta.url);
const coversDir = new URL('../src/assets/covers/', import.meta.url);

// Astro converts a cut-off JPEG without an error, leaving part of it gray.
function isCompleteJpeg(bytes) {
  const hex = bytes.toString('hex');
  return hex.startsWith('ffd8') && hex.endsWith('ffd9');
}

const books = parse(await readFile(booksFile, 'utf8'));
const wanted = new Set(
  books.filter((book) => book.cover).map((book) => `${book.cover}.jpg`)
);
const invalid = [...wanted].filter((file) => !/^\d+\.jpg$/.test(file));
if (invalid.length) throw new Error(`Invalid cover IDs: ${invalid}`);

// Git drops the folder when it has no covers.
await mkdir(coversDir, { recursive: true });
const files = (await readdir(coversDir)).filter((file) =>
  /^\d+\.jpg$/.test(file)
);
const complete = new Set();
for (const file of files) {
  if (isCompleteJpeg(await readFile(new URL(file, coversDir)))) {
    complete.add(file);
  }
}
const missing = [...wanted].filter((file) => !complete.has(file));
const unused = files.filter((file) => !wanted.has(file));

// Downloading in CI would hide uncommitted covers and let an Open Library
// outage block a deploy.
if (process.env.CI && (missing.length || unused.length)) {
  console.error(
    [
      'src/assets/covers/ does not match src/content/books.yaml.',
      `Missing or incomplete: ${missing.join(', ') || 'none'}`,
      `Unused: ${unused.join(', ') || 'none'}`,
      'Run `npm run build` locally and commit src/assets/covers/.',
    ].join('\n')
  );
  process.exit(1);
}

for (const [index, file] of missing.entries()) {
  // Open Library asks clients not to crawl its covers.
  if (index) await sleep(1000);
  const id = file.replace('.jpg', '');
  // Without default=false an unknown ID returns a blank image with status 200.
  const url = `https://covers.openlibrary.org/b/id/${id}-L.jpg?default=false`;
  const response = await fetch(url, { signal: AbortSignal.timeout(30_000) });
  if (!response.ok) throw new Error(`${url} returned ${response.status}`);
  const image = Buffer.from(await response.arrayBuffer());
  if (!isCompleteJpeg(image)) throw new Error(`${url} is not a complete JPEG`);
  await writeFile(new URL(file, coversDir), image);
  console.log(`Downloaded cover ${file}. Commit it with books.yaml.`);
}

// Last, so a failed download never costs an existing cover.
for (const file of unused) {
  await rm(new URL(file, coversDir));
  console.log(`Deleted unused cover ${file}`);
}
