const TYPES = ['plugin', 'skill', 'agent', 'doc'];
const MAX_QUERY = 200;
const SNIPPET = 160;
const WORD = /[\p{L}\p{N}]+/gu;
const COMMON = new Set((
  'a an and are as at be by can do does for from have help how i in is it like me my need of on or please should some '
  + 'something someone that the there this to use want we what when where which who with would you your put find looking '
  + 'skill skills agent agents plugin plugins'
).split(' '));
const ENDINGS = ['ations', 'ation', 'ures', 'ure', 'ings', 'ing', 'ers', 'er', 'ed', 'es', 's'];

export function createSearch(MiniSearch, docs) {
  const byId = new Map(docs.map(doc => [doc.id, doc]));
  const index = new MiniSearch({
    fields: ['name', 'description', 'text'],
    storeFields: ['type'],
    tokenize: words,
    processTerm: normalize,
    searchOptions: {
      boost: { name: 5, description: 3 },
      prefix: term => term.length >= 3,
      fuzzy: term => (term.length >= 5 ? 0.2 : false),
      boostDocument: (id, term, stored) => (stored.type === 'doc' ? 0.5 : 1),
    },
  });
  index.addAll(docs);

  return query => {
    const cleaned = query.slice(0, MAX_QUERY);
    if (!words(cleaned).some(normalize)) return docs.map(({ id }) => ({ id, snippet: null }));
    const found = index.search(cleaned);
    return found.filter(({ score }) => score >= found[0].score * 0.1).map(({ id, terms }) => ({ id, snippet: snippet(byId.get(id), new Set(terms)) }));
  };
}

export function parseState(params) {
  const type = params.get('type');
  return { q: (params.get('q') ?? '').slice(0, MAX_QUERY), type: TYPES.includes(type) ? type : 'all' };
}

export function requestUrl(repo, query) {
  const need = query.trim().slice(0, MAX_QUERY);
  const params = new URLSearchParams({
    title: `Plugin request: ${need}`,
    body: `**What are you trying to do?**\n\n\n**What did you search for?**\n\n${need}\n`,
  });
  return `https://github.com/${repo}/issues/new?${params}`;
}

const words = text => text.match(WORD) ?? [];

function normalize(word) {
  const term = word.toLowerCase();
  if (term.length < 2 || COMMON.has(term)) return null;
  if (term.length < 4) return term;
  const ending = ENDINGS.find(item => term.endsWith(item) && term.length - item.length >= 4);
  return (ending ? term.slice(0, -ending.length) : term).replace(/e$/, '');
}

function snippet({ name, description, text }, terms) {
  const source = [text, description, name].map(plainText).find(value => findHits(value, terms).length);
  if (!source) return null;
  const hits = findHits(source, terms);
  const [start, end] = widen(source, bestWindow(hits));
  const parts = [];
  let position = start;
  for (const hit of hits.filter(item => item.start >= start && item.end <= end)) {
    if (hit.start > position) parts.push({ text: source.slice(position, hit.start), hit: false });
    parts.push({ text: source.slice(hit.start, hit.end), hit: true });
    position = hit.end;
  }
  if (position < end) parts.push({ text: source.slice(position, end), hit: false });
  if (start > 0) parts.unshift({ text: '…', hit: false });
  if (end < source.length) parts.push({ text: '…', hit: false });
  return parts;
}

function plainText(markdown) {
  return markdown
    .replace(/^\s*(?:#+|>|[-*]|\d+\.)\s+/gm, '')
    .replace(/^\s*\|?[\s|:-]+\|\s*$/gm, '')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/`|\*\*/g, '')
    .replace(/(?:^|\s)\|(?=\s|$)/gm, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function findHits(text, terms) {
  return [...text.matchAll(WORD)]
    .map(match => ({ term: normalize(match[0]), start: match.index, end: match.index + match[0].length }))
    .filter(({ term }) => terms.has(term));
}

function bestWindow(hits) {
  let best = { score: 0 };
  hits.forEach((first, index) => {
    const inside = hits.slice(index, index + SNIPPET).filter(hit => hit.end <= first.start + SNIPPET);
    const score = new Set(inside.map(hit => hit.term)).size;
    if (score > best.score) best = { score, start: first.start, end: inside.at(-1).end };
  });
  return best.score ? best : hits[0];
}

function widen(text, { start, end }) {
  const spare = Math.max(0, SNIPPET - (end - start));
  let from = Math.max(0, start - Math.floor(spare / 2));
  let to = Math.min(text.length, from + Math.max(SNIPPET, end - from));
  if (from > 0) from = Math.min(start, text.indexOf(' ', from) + 1 || start);
  if (to < text.length) to = Math.max(end, text.lastIndexOf(' ', to));
  return [from, to];
}
