import assert from 'node:assert/strict';
import test from 'node:test';
import { matchesSearch, searchWords } from '../src/utils/search.ts';

const matches = (query, text) =>
  matchesSearch(searchWords(query), searchWords(text));

test('search matches word starts, ignoring case and accents', () => {
  assert.ok(
    matches('ishiguro remains', 'The Remains of the Day Kazuo Ishiguro')
  );
  assert.ok(matches('found', 'Second Foundation Isaac Asimov'));
  assert.ok(matches('', 'Any book'));
  assert.ok(matches('dont know', "You Don't Know JS"));
  assert.ok(!matches('ham', 'The Intelligent Investor Benjamin Graham'));
  assert.ok(!matches('asimov zz', 'Foundation Isaac Asimov'));
});

test('search forgives one typo in words of five or more letters', () => {
  assert.ok(matches('marqez', 'Gabriel García Márquez'));
  assert.ok(matches('asimvo', 'Foundation Isaac Asimov'));
  assert.ok(matches('founx', 'Foundation'));
  assert.ok(matches('foound', 'Second Foundation'));
});

test('search rejects typos in short words, first letters, or twice in a word', () => {
  assert.ok(!matches('ryan', 'The Fountainhead Ayn Rand'));
  assert.ok(!matches('bsimov', 'Foundation Isaac Asimov'));
  assert.ok(!matches('bradbxxy', 'Fahrenheit 451 Ray Bradbury'));
});
