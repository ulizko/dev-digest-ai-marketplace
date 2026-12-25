import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { BuildError, readRepo } from '../lib/read.mjs';
import { catalogRepo, makeRepo, manifest, onePlugin, skill } from './helpers.mjs';

const find = (repo, type) => repo.artifacts.find(a => a.type === type);

test('reads the catalog', () => {
  const { artifacts, warnings } = readRepo(catalogRepo());
  const count = type => artifacts.filter(a => a.type === type).length;
  assert.deepEqual([count('plugin'), count('skill'), count('agent'), count('doc')], [3, 3, 2, 5]);
  const reviewer = artifacts.find(a => a.name === 'architecture-reviewer');
  assert.equal(reviewer.url, 'plugins/architecture-review/agents/architecture-reviewer/');
  assert.equal(reviewer.invocation, '@agent-architecture-review:architecture-reviewer');
  assert.match(reviewer.description, /^Read-only architecture reviewer/);
  assert.deepEqual(warnings, []);
});

test('orders by type, then name', () => {
  const { artifacts } = readRepo(catalogRepo());
  assert.deepEqual(artifacts.slice(0, 5).map(a => a.name), [
    'architecture-review', 'engineering-paved-path', 'research-tools', 'engineering-insights', 'onion-architecture',
  ]);
});

test('doc description is its first paragraph', () => {
  const { artifacts } = readRepo(catalogRepo());
  assert.equal(artifacts.find(a => a.name === 'README.md').description, 'A public plugin marketplace for Claude Code.');
});

test('skill supporting files are searchable', () => {
  const found = find(readRepo(onePlugin({ 'skills/x/SKILL.md': skill('x'), 'skills/x/examples.md': 'zebra' })), 'skill');
  assert.match(found.text, /zebra/);
  assert.doesNotMatch(found.body, /zebra/);
});

test('hooks, .mcp.json and scripts are in the plugin text', () => {
  const found = find(readRepo(onePlugin({
    'hooks/hooks.json': { hooks: { note: 'hookword' } }, '.mcp.json': { note: 'mcpword' }, 'scripts/run.sh': 'echo scriptword',
  })), 'plugin');
  for (const word of ['hookword', 'mcpword', 'scriptword']) assert.match(found.text, new RegExp(word));
});

test('name falls back to folder or file name', () => {
  const repo = readRepo(onePlugin({
    'skills/by-folder/SKILL.md': '---\ndescription: d\n---\n', 'agents/by-file.md': '---\ndescription: d\n---\n',
  }));
  assert.equal(find(repo, 'skill').name, 'by-folder');
  assert.equal(find(repo, 'agent').name, 'by-file');
});

test('agent in a subfolder keeps the subfolder in its address and invocation', () => {
  const agent = find(readRepo(onePlugin({ 'agents/review/a.md': skill('security') })), 'agent');
  assert.equal(agent.url, 'plugins/p/agents/review/security/');
  assert.equal(agent.invocation, '@agent-p:review:security');
});

test('CRLF frontmatter parses', () => {
  const found = find(readRepo(onePlugin({ 'skills/x/SKILL.md': skill('x').replaceAll('\n', '\r\n') })), 'skill');
  assert.equal(found.description, 'About x');
});

test('plugin without README uses its description as body', () => {
  assert.equal(find(readRepo(onePlugin()), 'plugin').body, 'About p');
});

test('untracked files are ignored', () => {
  const root = onePlugin();
  fs.mkdirSync(path.join(root, 'plugins/p/scripts'));
  fs.writeFileSync(path.join(root, 'plugins/p/scripts/local.sh'), 'secretword');
  const repo = readRepo(root);
  assert.equal(repo.plugins[0].files.has('scripts/local.sh'), false);
});

test('binary files are listed but not searched', () => {
  const repo = readRepo(onePlugin({ 'bin/tool': 'abc\0def' }));
  assert.equal(repo.plugins[0].files.get('bin/tool'), '');
});

test('unlisted plugin folder is left out with a warning', () => {
  const repo = readRepo(catalogRepo({ 'plugins/forgotten/.claude-plugin/plugin.json': manifest('forgotten') }));
  assert.equal(repo.plugins.length, 3);
  assert.match(repo.warnings[0], /plugins\/forgotten/);
});

test('symlinks to a tracked file and folder are read', () => {
  const repo = readRepo(makeRepo({
    '.claude-plugin/marketplace.json': { name: 'm', plugins: [{ name: 'p', source: './plugins/p' }] },
    'plugins/p/.claude-plugin/plugin.json': manifest('p'),
    'shared/skill/SKILL.md': skill('linked', 'zebra'),
    'shared/note.sh': 'giraffe',
    'plugins/p/skills/linked': { symlink: '../../../shared/skill' },
    'plugins/p/scripts/note.sh': { symlink: '../../../shared/note.sh' },
  }));
  assert.match(find(repo, 'skill').text, /zebra/);
  assert.match(find(repo, 'plugin').text, /giraffe/);
});

const broken = {
  'missing plugin.json': [() => makeRepo({ '.claude-plugin/marketplace.json': { name: 'm', plugins: [{ name: 'p', source: './plugins/p' }] } }), 'plugins/p/.claude-plugin/plugin.json'],
  'missing catalog': [() => makeRepo({ 'README.md': 'x' }), '.claude-plugin/marketplace.json'],
  'invalid JSON': [() => onePlugin({ '.claude-plugin/plugin.json': '{' }), 'plugins/p/.claude-plugin/plugin.json'],
  'invalid version': [() => onePlugin({}, { plugin: { version: 'one' } }), 'plugins/p/.claude-plugin/plugin.json'],
  'different names': [() => onePlugin({}, { plugin: { name: 'q' } }), 'plugins/p/.claude-plugin/plugin.json'],
  'invalid frontmatter': [() => onePlugin({ 'skills/x/SKILL.md': '---\nname: [\n---\n' }), 'plugins/p/skills/x/SKILL.md'],
  'missing plugin description': [() => onePlugin({}, { plugin: { description: '' } }), 'plugins/p/.claude-plugin/plugin.json'],
  'missing skill description': [() => onePlugin({ 'skills/x/SKILL.md': 'No frontmatter' }), 'plugins/p/skills/x/SKILL.md'],
  'duplicate address': [() => onePlugin({ 'skills/a/SKILL.md': skill('same'), 'skills/b/SKILL.md': skill('same') }), 'plugins/p/skills/b/SKILL.md'],
  'name that escapes the site folder': [() => onePlugin({ 'skills/x/SKILL.md': skill('../../x') }), 'plugins/p/skills/x/SKILL.md'],
  'external source': [() => onePlugin({}, { entry: { source: { source: 'github', repo: 'a/b' } } }), '.claude-plugin/marketplace.json'],
  'source above the repository': [() => onePlugin({}, { entry: { source: './../p' } }), '.claude-plugin/marketplace.json'],
  'symlink outside the repository': [() => onePlugin({ 'scripts/hosts': { symlink: '/etc/hosts' } }), 'plugins/p/scripts/hosts'],
  'symlink to an untracked file': [() => onePlugin({ 'scripts/config': { symlink: '../../../.git/config' } }), 'plugins/p/scripts/config'],
  'symlink cycle': [() => onePlugin({ 'scripts/loop': { symlink: '..' } }), 'plugins/p/scripts/loop'],
};
for (const key of ['skills', 'agents', 'commands', 'hooks', 'mcpServers']) {
  broken[`custom ${key} path`] = [() => onePlugin({}, { plugin: { [key]: './custom' } }), 'plugins/p/.claude-plugin/plugin.json'];
}
for (const [name, [create, file]] of Object.entries(broken)) {
  test(`build error: ${name}`, () => {
    assert.throws(() => readRepo(create()), error => {
      assert.ok(error instanceof BuildError, String(error.stack));
      assert.ok(error.message.startsWith(`${file}`), error.message);
      return true;
    });
  });
}

test('large supporting files stay out of the search text but in the plugin', () => {
  const { plugins } = readRepo(onePlugin({ 'servers/index.js': `bundled ${'x'.repeat(60_000)}`, 'scripts/a.sh': 'smallscript' }));
  assert.ok(!plugins[0].artifact.text.includes('bundled'));
  assert.ok(plugins[0].artifact.text.includes('smallscript'));
  assert.ok(plugins[0].files.has('servers/index.js'));
});

test('a skill hidden from the menu has no command', () => {
  const { plugins } = readRepo(onePlugin({ 'skills/x/SKILL.md': '---\ndescription: d\nuser-invocable: false\n---\n' }));
  assert.equal(plugins[0].skills[0].invocation, null);
});

test('a tracked file replaced by a symlink on disk is rejected', () => {
  const root = onePlugin({ 'scripts/a.sh': 'x' });
  const file = path.join(root, 'plugins/p/scripts/a.sh');
  fs.rmSync(file);
  fs.symlinkSync('/etc/hosts', file);
  assert.throws(() => readRepo(root), BuildError);
});

test('a submodule is rejected', () => {
  const root = onePlugin();
  execFileSync('git', ['update-index', '--add', '--cacheinfo', `160000,${'a'.repeat(40)},plugins/p/vendor`], { cwd: root });
  assert.throws(() => readRepo(root), error => error instanceof BuildError && error.message.startsWith('plugins/p/vendor: '));
});
