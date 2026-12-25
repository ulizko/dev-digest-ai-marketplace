import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { build } from '../build.mjs';
import { renderMarkdown } from '../lib/markdown.mjs';
import { BuildError } from '../lib/read.mjs';
import { catalogRepo, commit as commitFiles, git, manifest, onePlugin, skill, tempDir } from './helpers.mjs';

const repo = 'ulizko/dev-digest-ai-marketplace';
const commit = 'c0ffee0000000000000000000000000000000000';
const base = '/dev-digest-ai-marketplace/';

function site(root, options = {}) {
  const out = path.join(tempDir(), 'dist');
  const result = build({ root, out, base, repo, commit, ...options });
  return { ...result, out, has: file => fs.existsSync(path.join(out, file)), page: file => fs.readFileSync(path.join(out, file), 'utf8') };
}
const decode = html => html.replaceAll('&quot;', '"').replaceAll('&#39;', "'").replaceAll('&lt;', '<').replaceAll('&gt;', '>').replaceAll('&amp;', '&');
const text = html => decode(html.replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ');
const inCatalog = 'plugins/architecture-review/index.html';

test('writes every page', () => {
  const { files, page } = site(catalogRepo());
  assert.equal(files.filter(file => file.endsWith('index.html')).length, 11);
  assert.ok(files.includes('404.html'));
  const cards = [...page('index.html').matchAll(/<li[^>]*data-id="(\w+):/g)].map(match => match[1]);
  assert.deepEqual(cards, [...Array(3).fill('plugin'), ...Array(3).fill('skill'), ...Array(2).fill('agent'), ...Array(5).fill('doc')]);
});

for (const address of [base, '/']) {
  test(`every internal link and asset resolves under ${address}`, () => {
    const { files, has, page } = site(catalogRepo(), { base: address });
    let checked = 0;
    for (const file of files.filter(name => name.endsWith('.html'))) {
      for (const [, url] of page(file).matchAll(/(?:href|src)="([^"]+)"/g)) {
        if (/^https:/.test(url) || url.startsWith('#')) continue;
        assert.ok(url.startsWith(address), `${file}: ${url}`);
        const target = url.slice(address.length).split(/[?#]/)[0];
        assert.ok(has(target === '' || target.endsWith('/') ? `${target}index.html` : target), `${file}: ${url}`);
        checked += 1;
      }
    }
    assert.ok(checked > 50);
  });
}

test('artifact page', () => {
  const html = site(catalogRepo()).page('plugins/architecture-review/agents/architecture-reviewer/index.html');
  const content = text(html);
  assert.ok(content.includes('claude plugin marketplace add ulizko/dev-digest-ai-marketplace'));
  assert.ok(content.includes('claude plugin install architecture-review@dev-digest-ai-marketplace'));
  assert.ok(content.includes('@agent-architecture-review:architecture-reviewer'));
  assert.ok(content.includes("Collected automatically from the plugin's files. This is not a security review."));
  assert.ok(content.includes('No hooks, MCP servers or scripts found'));
  assert.ok(html.includes(`href="${base}plugins/engineering-paved-path/"`));
  assert.ok(html.includes(`https://github.com/${repo}/blob/${commit}/plugins/architecture-review/agents/architecture-reviewer.md`));
});

test('outdated dependency notice', () => {
  const root = catalogRepo({ 'plugins/engineering-paved-path/.claude-plugin/plugin.json': { name: 'engineering-paved-path', version: '0.2.0', description: 'd' } });
  const { page } = site(root);
  assert.ok(text(page(inCatalog)).includes('You will get an older version than the one described here'));
});

test('emergency removal keeps the build working and hides the install command', () => {
  const { page, has } = site(catalogRepo({ '.claude-plugin/marketplace.json': {
    name: 'dev-digest-ai-marketplace',
    plugins: [{ name: 'architecture-review', source: './plugins/architecture-review' }],
    renames: { 'engineering-paved-path': null },
  } }));
  assert.equal(has('plugins/engineering-paved-path/index.html'), false);
  assert.doesNotMatch(page(inCatalog), /claude plugin install/);
  assert.match(text(page(inCatalog)), /can't be installed now/);
  assert.doesNotMatch(page('index.html'), /claude plugin install/);
});

test('incomplete panel', () => {
  const content = text(site(onePlugin({ 'monitors/m.json': '{}' })).page('plugins/p/index.html'));
  assert.ok(content.includes('This list is incomplete'));
  assert.ok(content.includes('monitors/'));
  assert.ok(!content.includes('No hooks, MCP servers or scripts found'));
});

test('access panel shows what runs', () => {
  const content = text(site(onePlugin({
    'agents/a.md': '---\ndescription: d\ndisallowedTools: Write\n---\n',
    'skills/x/SKILL.md': '---\ndescription: d\nallowed-tools: Read\n---\n!`git status`\n',
    'hooks/hooks.json': { hooks: { PreToolUse: [{ matcher: 'Bash', hooks: [{ type: 'command', command: 'guard.sh' }] }] } },
    '.mcp.json': { mcpServers: { db: { command: 'npx db' } } },
    'scripts/run.sh': '',
  })).page('plugins/p/index.html'));
  for (const part of ['All tools available to agents, except Write', 'Can use without asking: Read', 'Runs when the skill is used', 'git status',
    'Runs automatically', 'PreToolUse', 'guard.sh', 'npx db', 'scripts/run.sh']) assert.ok(content.includes(part), part);
});

test('markdown is safe', () => {
  const html = renderMarkdown('<script>x</script>\n\n[x](javascript:alert(1)) <img src=x onerror=y>\n\n![alt](pic.png) [doc](../docs/X.md) [up](../../../../etc) [out](https://example.com)', { path: 'plugins/p/README.md', repo, commit });
  assert.doesNotMatch(html, /<script|<img|href="javascript/);
  assert.ok(html.includes(`<a href="https://github.com/${repo}/blob/${commit}/plugins/p/pic.png" rel="nofollow noopener">alt</a>`));
  assert.ok(html.includes(`href="https://github.com/${repo}/blob/${commit}/plugins/docs/X.md"`));
  assert.ok(!html.includes('/../'));
  assert.ok(html.includes('href="https://example.com"'));
});

test('content headings sit below the page heading', () => {
  assert.match(renderMarkdown('# Title', { path: 'README.md', repo, commit }), /<h3>Title<\/h3>/);
});

test('names and descriptions are escaped', () => {
  const { page } = site(onePlugin({}, { plugin: { description: '<b>&"\'' } }));
  for (const file of ['index.html', 'plugins/p/index.html']) {
    assert.ok(page(file).includes('&lt;b&gt;&amp;&quot;&#39;'));
    assert.doesNotMatch(page(file), /<b>&/);
  }
});

test('every page has the content security policy and no inline code', () => {
  const { files, page } = site(catalogRepo());
  for (const file of files.filter(name => name.endsWith('.html'))) {
    assert.match(page(file), /http-equiv="Content-Security-Policy" content="default-src &#39;none&#39;; script-src &#39;self&#39;/);
    assert.doesNotMatch(page(file), /<script(?![^>]*\ssrc=)|<style|\sstyle=|\son\w+=/);
  }
});

test('size limit', () => {
  assert.ok(site(catalogRepo()).homeBytes < 300_000);
  const noise = crypto.randomBytes(300_000).toString('base64');
  assert.throws(() => site(onePlugin({ 'skills/x/SKILL.md': skill('x', noise) })), BuildError);
});

test('unmet dependency range and extra settings are shown', () => {
  const root = catalogRepo({
    'plugins/engineering-paved-path/.claude-plugin/plugin.json': { name: 'engineering-paved-path', version: '0.0.1', description: 'd' },
    'plugins/architecture-review/.mcp.json': { db: { command: 'x', env: { KEY: 'secret-value' } } },
  });
  const content = text(site(root).page(inCatalog));
  assert.ok(content.includes('The version described here is not in this range'));
  assert.ok(!content.includes('You will get an older version'));
  assert.ok(content.includes('also sets: env'));
  assert.ok(!content.includes('secret-value'));
});

test('commands that run on load are not described as nothing found', () => {
  const content = text(site(onePlugin({ 'skills/x/SKILL.md': skill('x', '!`git status`') })).page('plugins/p/index.html'));
  assert.ok(content.includes('Runs when the skill is used'));
  assert.ok(!content.includes('No hooks, MCP servers or scripts found'));
});

test('copy buttons on a page have different names', () => {
  const html = site(catalogRepo()).page('plugins/architecture-review/agents/architecture-reviewer/index.html');
  const labels = [...html.matchAll(/class="copy js-only"[^>]*aria-label="([^"]+)"/g)].map(match => match[1]);
  assert.deepEqual(labels, ['Copy: install command', 'Copy: how to use it']);
});

test('plugin page shows the owner and compatibility', () => {
  const author = { name: 'Ann', url: 'https://example.com/ann' };
  const html = site(onePlugin({ 'COMPATIBILITY.md': '# Compatibility\n\nNeeds 2.1.219.' }, { plugin: { author } })).page('plugins/p/index.html');
  assert.ok(html.includes('By <a href="https://example.com/ann">Ann</a>'));
  assert.match(html, /<h2>Compatibility<\/h2>\s*<p>Needs 2\.1\.219\.<\/p>/);
});

test('owner falls back to the marketplace owner, unsafe links are dropped', () => {
  const owner = { name: 'Team', url: 'javascript:alert(1)' };
  const html = site(onePlugin({}, { catalog: { owner } })).page('plugins/p/index.html');
  assert.ok(text(html).includes('By Team'));
  assert.doesNotMatch(html, /javascript:/);
  assert.match(text(html), /Compatibility Not stated/);
});

test("what's new lists versions that reached main, newest first", () => {
  const root = onePlugin();
  const release = (version, notes = {}) => ({ 'plugins/p/.claude-plugin/plugin.json': manifest('p', { version }), ...notes });
  const changelog = '# Changelog\n\n## 0.2.0\n\n- Added search\n\n## 0.1.0\n\n- Old notes\n';
  git(root, ['switch', '-q', '-c', 'next']);
  commitFiles(root, release('0.2.0-beta.1'), '2026-01-02');
  commitFiles(root, release('0.2.0', { 'plugins/p/CHANGELOG.md': changelog }), '2026-01-03');
  git(root, ['switch', '-q', 'main']);
  git(root, ['merge', '-q', '--no-ff', '-m', 'm', 'next'], '2026-01-05');
  commitFiles(root, release('0.3.0'), '2026-01-06');
  const content = text(site(root).page('whats-new/index.html'));
  assert.match(content, /p 0\.3\.0 2026-01-06 No release notes.* p 0\.2\.0 2026-01-05 .*Added search.* p 0\.1\.0 2026-01-01 Old notes/);
  assert.ok(!content.includes('beta'));
});

test('a shallow clone fails the build instead of losing releases', () => {
  const root = onePlugin();
  commitFiles(root, { 'plugins/p/README.md': 'x' });
  const clone = path.join(tempDir(), 'clone');
  git(root, ['clone', '-q', '--depth', '1', `file://${root}`, clone]);
  assert.throws(() => site(clone), /full git history/);
});

test('getting started covers the whole life of a plugin and is linked from every page', () => {
  const { files, page } = site(catalogRepo());
  const content = text(page('getting-started/index.html'));
  for (const command of ['marketplace add ulizko/dev-digest-ai-marketplace', 'install <plugin>@dev-digest-ai-marketplace', 'update <plugin>@', 'uninstall <plugin>@']) {
    assert.ok(content.includes(`claude plugin ${command}`), command);
  }
  for (const file of files.filter(name => name.endsWith('.html'))) {
    for (const target of ['whats-new/', 'getting-started/']) assert.ok(page(file).includes(`href="${base}${target}"`), `${file}: ${target}`);
  }
});

test('a changelog heading without text counts as no release notes', () => {
  const content = text(site(onePlugin({ 'CHANGELOG.md': '## 0.1.0' })).page('whats-new/index.html'));
  assert.match(content, /2026-01-01 No release notes\./);
});
