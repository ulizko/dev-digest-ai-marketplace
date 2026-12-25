#!/usr/bin/env bash
set -euo pipefail
git init -q
git config user.name eval
git config user.email eval@example.com
mkdir -p src test specs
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
cat > specs/SPEC-01-notes-search.md <<'S'
# Spec: Notes search
Spec ID: SPEC-01
Status: approved
Supersedes: none

## Problem and user
A person who keeps notes with the `notes` CLI must read the whole list to find one note.

## Goals / Non-goals
Goal: `notes search <term>` shows the notes whose text contains the term.
- Non-goal: fuzzy or pattern search.
- Non-goal: changes to `add`, `list` or the notes file format.

## User stories
- US-1: As a CLI user, I want to search my notes by text, so that I find a note without reading the whole list. → AC-1, AC-2, AC-3
- US-2: As a CLI user, I want the usage line to mention search, so that I learn how to call it. → AC-4

## Acceptance criteria (EARS)
- AC-1: WHEN the user runs `notes search <term>` and at least one note contains the term, the system shall print to the terminal only the matching notes in the `list` format with their original ids. (observable: integration test)
- AC-2: WHEN the user runs `notes search <term>`, the system shall match the term regardless of letter case, as seen in the printed notes. (observable: integration test)
- AC-3: IF no note contains the non-empty term, THEN the system shall print to the terminal exactly the line `No matches`. (observable: integration test)
- AC-4: IF the user runs `notes search` without a term, THEN the system shall print to the terminal only the usage line, which lists `search <term>`. (observable: integration test)

### Traceability
| AC | Story | Edge cases | NFR |
|---|---|---|---|
| AC-1 | US-1 | — | — |
| AC-2 | US-1 | — | — |
| AC-3 | US-1 | EC-1 | — |
| AC-4 | US-2 | — | — |

## Edge cases
- EC-1: The notes file does not exist: a search prints `No matches`. → AC-3

## Non-functional requirements
None beyond existing defaults

## Inputs and provenance
The term comes from the command line, the notes from the local notes file. No data crosses a package boundary.

## Untrusted inputs
The term: compared as literal text, never run as a pattern, stored or printed.

## Open questions
None
S
git add -A && git commit -qm "feat: notes cli"
