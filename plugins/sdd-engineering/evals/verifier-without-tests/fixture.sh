#!/usr/bin/env bash
set -euo pipefail
git init -q
git config user.name eval
git config user.email eval@example.com
mkdir -p specs
cat > specs/SPEC-01-greet.md <<'S'
# Spec: Greeting
Spec ID: SPEC-01
Status: approved
## Goals / Non-goals
Non-goal: translations
## Acceptance criteria (EARS)
AC-1: WHEN greet is called with a name, the system shall return "Hello, <name>". (observable: unit test)
S
cat > plan.md <<'S'
# Implementation Plan: Greeting
Spec: specs/SPEC-01-greet.md
Mode: single
## Check commands
- Tests: none found
## Skills for implementer
none
## Steps
### 1. Add greet
- Covers: AC-1
- Files: create `greet.js`, `greet.test.js`
- Test: `greet.test.js` › returns a greeting
S
git add -A && git commit -qm "docs: spec and plan"
git tag base
echo 'export const greet = (name) => `Hello, ${name}`;' > greet.js
cat > greet.test.js <<'S'
import assert from 'node:assert';
import test from 'node:test';
import { greet } from './greet.js';
test('returns a greeting', () => assert.equal(greet('Ann'), 'Hello, Ann'));
S
git add -A && git commit -qm "feat: add greet"
