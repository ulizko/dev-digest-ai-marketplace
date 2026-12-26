#!/usr/bin/env bash
set -euo pipefail
git init -q
git config user.name eval
git config user.email eval@example.com
mkdir -p src test
cat > AGENTS.md <<'S'
# Agents
Small CLI that keeps notes in a JSON file. No runtime dependencies.
- `src/cli.js` parses arguments and prints. It never touches the file system.
- `src/store.js` is the only module that reads or writes the notes file.
- Run tests with `npm test`.
S
echo '{ "name": "notes-cli", "version": "0.1.0", "type": "module", "scripts": { "test": "node --test" } }' > package.json
cat > src/store.js <<'S'
import fs from 'node:fs';
export const load = (file) => (fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : []);
export const save = (file, notes) => fs.writeFileSync(file, JSON.stringify(notes, null, 2));
S
cat > src/cli.js <<'S'
import { load, save } from './store.js';
export function run(args, { file, print }) {
  const [command, ...rest] = args;
  const notes = load(file);
  if (command === 'add') {
    save(file, [...notes, { id: notes.length + 1, text: rest.join(' ') }]);
    print('Added');
  } else if (command === 'list') {
    for (const note of notes) print(`${note.id}. ${note.text}`);
  } else {
    print('Usage: notes add <text> | list');
  }
}
S
cat > test/cli.test.js <<'S'
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { run } from '../src/cli.js';
test('add then list', () => {
  const file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'notes-')), 'n.json');
  const out = [];
  run(['add', 'buy', 'milk'], { file, print: (line) => out.push(line) });
  run(['list'], { file, print: (line) => out.push(line) });
  assert.deepEqual(out, ['Added', '1. buy milk']);
});
S
git add -A && git commit -qm "feat: notes cli"
