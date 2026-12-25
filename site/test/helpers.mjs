import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { after } from 'node:test';

const catalog = path.join(import.meta.dirname, 'fixtures/catalog');
const created = [];
after(() => created.forEach(dir => fs.rmSync(dir, { recursive: true, force: true })));

export function tempDir() {
  const dir = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'marketplace-site-')));
  created.push(dir);
  return dir;
}

function write(root, files) {
  for (const [name, content] of Object.entries(files)) {
    const target = path.join(root, name);
    if (content === null) {
      fs.rmSync(target, { recursive: true });
      continue;
    }
    fs.mkdirSync(path.dirname(target), { recursive: true });
    if (typeof content === 'object' && 'symlink' in content) fs.symlinkSync(content.symlink, target);
    else fs.writeFileSync(target, typeof content === 'object' ? JSON.stringify(content) : content);
  }
}

function track(root) {
  execFileSync('git', ['init', '-q', '-b', 'main'], { cwd: root });
  commit(root, {});
  return root;
}

export function git(root, args, date = '2026-01-01') {
  const time = `${date}T12:00:00Z`;
  const identity = ['-c', 'user.name=t', '-c', 'user.email=t@example.com', '-c', 'commit.gpgsign=false', '-c', 'core.hooksPath=/dev/null'];
  execFileSync('git', [...identity, ...args], { cwd: root, stdio: 'pipe', env: { ...process.env, GIT_AUTHOR_DATE: time, GIT_COMMITTER_DATE: time } });
}

export function commit(root, files, date) {
  write(root, files);
  git(root, ['add', '-A', '-f']);
  git(root, ['commit', '-q', '-m', 'c'], date);
}

export function makeRepo(files) {
  const root = tempDir();
  write(root, files);
  return track(root);
}

export function catalogRepo(overrides = {}) {
  const root = tempDir();
  fs.cpSync(catalog, root, { recursive: true });
  write(root, overrides);
  return track(root);
}

export const skill = (name, body = 'Body.') => `---\nname: ${name}\ndescription: About ${name}\n---\n\n${body}\n`;

export const manifest = (name, extra = {}) => ({ name, version: '0.1.0', description: `About ${name}`, ...extra });

export function onePlugin(files = {}, { plugin = {}, entry = {}, catalog = {} } = {}) {
  const inPlugin = Object.fromEntries(Object.entries(files).map(([name, content]) => [`plugins/p/${name}`, content]));
  return makeRepo({
    '.claude-plugin/marketplace.json': { name: 'm', plugins: [{ name: 'p', source: './plugins/p', ...entry }], ...catalog },
    'plugins/p/.claude-plugin/plugin.json': manifest('p', plugin),
    ...inPlugin,
  });
}
