import assert from 'node:assert/strict';
import { test } from 'node:test';
import { resolveDependencies } from '../lib/dependencies.mjs';
import { BuildError, readRepo } from '../lib/read.mjs';
import { catalogRepo, makeRepo, manifest } from './helpers.mjs';

function resolve(name, plugins, catalog = {}) {
  const files = { '.claude-plugin/marketplace.json': { name: 'm', plugins: Object.keys(plugins).map(p => ({ name: p, source: `./plugins/${p}` })), ...catalog } };
  for (const [p, extra] of Object.entries(plugins)) files[`plugins/${p}/.claude-plugin/plugin.json`] = manifest(p, extra);
  const repo = readRepo(makeRepo(files));
  return resolveDependencies(repo.plugins.find(p => p.name === name), repo.plugins, repo.marketplace);
}
const on = (name, version) => ({ name, version });

test('architecture-review installs engineering-paved-path', () => {
  const { plugins, marketplace } = readRepo(catalogRepo());
  assert.deepEqual(resolveDependencies(plugins.find(p => p.name === 'architecture-review'), plugins, marketplace), {
    installs: [{ name: 'engineering-paved-path', range: '^0.1.0', outdated: false, unmet: false }],
    removed: [],
  });
});

test('indirect dependencies are included once', () => {
  const { installs } = resolve('a', { a: { dependencies: ['b', 'c'] }, b: { dependencies: ['c'] }, c: {} });
  assert.deepEqual(installs.map(i => i.name), ['b', 'c']);
});

test('ranges from several plugins are combined', () => {
  const { installs } = resolve('a', { a: { dependencies: ['b', on('c', '^0.1.0')] }, b: { dependencies: [on('c', '~0.2.0')] }, c: {} });
  assert.deepEqual(installs.find(i => i.name === 'c'), { name: 'c', range: '^0.1.0 and ~0.2.0', outdated: false, unmet: true });
});

test('a cycle terminates and leaves out the plugin itself', () => {
  const { installs } = resolve('a', { a: { dependencies: ['b'] }, b: { dependencies: ['a'] } });
  assert.deepEqual(installs.map(i => i.name), ['b']);
});

test('version on main outside the range is outdated', () => {
  const { installs } = resolve('a', { a: { dependencies: [on('b', '^0.1.0')] }, b: { version: '0.2.0' } });
  assert.deepEqual([installs[0].outdated, installs[0].unmet], [true, false]);
});

test('version on main below the range is unmet, not outdated', () => {
  const { installs } = resolve('a', { a: { dependencies: [on('b', '^2.0.0')] }, b: {} });
  assert.deepEqual([installs[0].outdated, installs[0].unmet], [false, true]);
});

test('dependency with a null rename is removed', () => {
  assert.deepEqual(resolve('a', { a: { dependencies: ['gone'] } }, { renames: { gone: null } }), { installs: [], removed: ['gone'] });
});

test('unknown dependency and dependency from another marketplace fail the build', () => {
  assert.throws(() => resolve('a', { a: { dependencies: ['nope'] } }), BuildError);
  assert.throws(() => resolve('a', { a: { dependencies: ['b@other'] }, b: {} }), BuildError);
});
