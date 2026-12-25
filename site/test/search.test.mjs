import assert from 'node:assert/strict';
import { test } from 'node:test';
import MiniSearch from 'minisearch';
import { readRepo } from '../lib/read.mjs';
import { createSearch, parseState, requestUrl } from '../lib/search.mjs';
import { catalogRepo } from './helpers.mjs';

const { artifacts } = readRepo(catalogRepo());
const search = createSearch(MiniSearch, artifacts);
const names = query => search(query).map(result => artifacts.find(a => a.id === result.id).name);
const hits = query => search(query)[0].snippet.filter(part => part.hit).map(part => part.text.toLowerCase());

const cases = [
  ['I need a skill for reviewing architecture', ['architecture-reviewer', 'architecture-review']],
  ['where do I put a react component', ['ui-architecture']],
  ['capture learnings', ['engineering-insights']],
  ['rollback a release', ['docs/RELEASES.md']],
];
for (const [query, top] of cases) test(query, () => assert.deepEqual(names(query).slice(0, top.length), top));

test('reserch', () => assert.deepEqual(names('reserch').slice(0, 2).sort(), ['research-tools', 'researcher']));
test('kubernetes', () => assert.deepEqual(names('kubernetes'), []));
test('agent', () => assert.equal(names('agent').length, 13));

test('an empty query keeps the given order without snippets', () => {
  assert.deepEqual(search('  ').map(r => r.id), artifacts.map(a => a.id));
  assert.equal(search('')[0].snippet, null);
});

test('results far below the best one are dropped', () => {
  assert.equal(names('research').includes('README.md'), false);
});

test('every snippet is at most 200 characters and contains a hit', () => {
  for (const query of ['reviewing architecture', 'reserch', 'database query layer', 'release']) {
    for (const { id, snippet } of search(query)) {
      assert.ok(snippet.map(p => p.text).join('').length <= 200, `${query}: ${id}`);
      assert.ok(snippet.some(p => p.hit), `${query}: ${id}`);
    }
  }
});

test('reviewing highlights other forms of the word', () => {
  assert.ok(hits('reviewing').some(word => /^review/.test(word) && word !== 'reviewing'));
});

test('symbols and very long queries do not throw', () => {
  for (const query of ['*+?^${}()|[]\\', '<script>alert(1)</script>', '__proto__ constructor', 'word '.repeat(1000), 'x'.repeat(5000)]) search(query);
});

test('request link carries the query safely', () => {
  const url = new URL(requestUrl('ulizko/dev-digest-ai-marketplace', 'a & b # <c>'));
  assert.equal(url.origin + url.pathname, 'https://github.com/ulizko/dev-digest-ai-marketplace/issues/new');
  assert.equal(url.searchParams.get('title'), 'Plugin request: a & b # <c>');
  assert.match(url.searchParams.get('body'), /a & b # <c>/);
  assert.ok(requestUrl('a/b', 'я'.repeat(5000)).length < 8000);
});

test('snippets do not show Markdown syntax', () => {
  for (const query of ['reviewing architecture', 'rollback a release', 'reserch', 'react component']) {
    for (const { id, snippet } of search(query)) assert.doesNotMatch(snippet.map(p => p.text).join(''), /`|\*\*|\]\(|(^|\s)(#+|\||>) /, `${query}: ${id}`);
  }
});

test('shared links are parsed safely', () => {
  const state = query => parseState(new URLSearchParams(query));
  assert.deepEqual(state('type=nonsense'), { q: '', type: 'all' });
  assert.deepEqual(state('q=one&q=two&type=skill'), { q: 'one', type: 'skill' });
  assert.equal(state(`q=${'x'.repeat(500)}`).q.length, 200);
  assert.deepEqual(state('type=constructor'), { q: '', type: 'all' });
});

test('every word of every artifact can be searched', () => {
  const corpus = new Set(artifacts.flatMap(({ name, description, text }) => `${name} ${description} ${text}`.match(/[\p{L}\p{N}]+/gu)));
  for (const word of corpus) assert.doesNotThrow(() => search(word), word);
});

test('a match only inside a link address has no snippet', () => {
  const only = createSearch(MiniSearch, [{ id: 'a', type: 'doc', name: 'n', description: 'd', text: '[here](https://example.com/zebra)' }]);
  assert.deepEqual(only('zebra'), [{ id: 'a', snippet: null }]);
});

const oneDoc = text => createSearch(MiniSearch, [{ id: 'a', type: 'doc', name: 'n', description: 'd', text }]);

test('singular and plural find each other', () => {
  for (const [one, many] of [['file', 'files'], ['rule', 'rules'], ['hook', 'hooks'], ['tree', 'trees'], ['release', 'releases']]) {
    assert.equal(oneDoc(many)(one).length, 1, `${one} finds ${many}`);
    assert.equal(oneDoc(one)(many).length, 1, `${many} finds ${one}`);
  }
});

test('a document with very many matches stays fast', () => {
  const find = oneDoc('zebra '.repeat(100_000));
  const start = performance.now();
  find('zebra');
  assert.ok(performance.now() - start < 2000);
});
