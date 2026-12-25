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
  execFileSync('git', ['init', '-q'], { cwd: root });
  execFileSync('git', ['add', '-A', '-f'], { cwd: root });
  return root;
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
