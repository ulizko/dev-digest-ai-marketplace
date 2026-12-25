---
name: run-plan
description: Use when the user runs /sdd-engineering:run-plan <spec> <plan> or /sdd-engineering:run-plan resume <spec-slug> to implement an approved spec and Implementation Plan in this session.
argument-hint: <spec path> <plan path> [bug-reviewer=<agent or command>] | resume <spec-slug>
disable-model-invocation: true
---

# Run a plan

Arguments: $ARGUMENTS

`sdd-engineering:spec-creator` and `sdd-engineering:implementation-planner` run
before this, by hand. This session orchestrates and is the only one that
commits, every commit after the user's yes.

## Inputs

| Input | Where it comes from |
|---|---|
| Spec, plan | the arguments |
| Reports folder | the folder the plan is in; by default `.agent-reports/<spec-slug>/`. It holds only this run's files |
| Check commands | the plan's "Check commands" |
| Bug reviewer | `bug-reviewer=` or the user's answer in section 0: any agent, skill or command they have |

## State file

`<reports folder>/run-plan.md`. Write it at the start and update it after every
step below; `resume` finds it by slug in `.agent-reports/`, or in the folder the
user names, and continues at `Next`.

```markdown
# run-plan: <spec-slug>
Spec: <path> · Plan: <path> · Mode: multi|single · BASE: <sha>
Tests: <command> | none (user confirmed <date>)
Bug reviewer: <name> | none
Phase: code | arch | bugs | finish | done
Next: <the exact next action, e.g. "commit after yes">
Branch: <name> · HEAD: <sha> · Tree: <snapshot after the last step>
Commits: <sha> <subject>
Steps: <n> done | blocked … (plan step numbers)
Rounds: arch 0/2 · bugs 0/2 · verifier 0/2
Snapshots: <phase> r<n> before <tree> after <tree>
Reports: <agent> → <report path>
Accepted: <finding> — <user's reason>
```

A snapshot is the output of
`sh "${CLAUDE_SKILL_DIR}/scripts/tree-snapshot.sh"`, a git tree hash of the
working tree with untracked files. `git diff <before> <after>` is exactly what a
fix round changed.

On `resume`, compare the branch, `git rev-parse HEAD` and a new snapshot with
`Branch`, `HEAD` and `Tree`. If anything differs, show the difference and ask
before you continue. A yes to a commit from an earlier session doesn't count: ask
again.

## 0. Start

1. Read the spec and the plan. Stop and tell the user if the spec is not
   `Status: approved` or the plan has no `Mode:`.
2. The repository needs at least one commit. If `git ls-files <reports folder>`
   prints anything, or the folder holds files that don't belong to this run: stop and ask the user to move
   the plan to `.agent-reports/<spec-slug>/`. If `git check-ignore -q <plan path>`
   fails, write a `.gitignore` with the single line `*` into the reports folder. It
   ignores the folder and itself. Never overwrite an existing `.gitignore`: stop
   and ask.
3. `git status --porcelain` must be empty. If only the approved spec is
   uncommitted, offer to commit it first. For anything else, stop and show it.
4. Ask the user in one message only what is still open:
   - the current branch is the default branch → create a branch? Suggest a name
     that follows the repository's rules;
   - the plan has no `Approved:` line → do they approve it? On yes add
     `Approved: <date>` as its second line;
   - the plan says `Tests: none found` → which command runs the tests? Without
     one, every criterion that needs an automated test ends as `UNVERIFIABLE`,
     never `PASS`;
   - no bug reviewer was named → which one to use? Without one, the final report
     says "bug review not run".
5. `BASE` = `git rev-parse HEAD`. Write the state file. Write a test command the
   user gave into the plan's "Check commands", with "from the user" as its
   source, and into every step whose Verify says `UNVERIFIABLE: no test command`.
6. If this session already holds the spec and planning work, recommend
   `/sdd-engineering:run-plan resume <spec-slug>` in a new session.

**Checks** below means the plan's check commands for the changed packages. They
are a gate: after every fix and before every code commit they must pass. Fix a
failure this change caused. Show the user a failure that predates it, and go on
only after their yes, recorded in `Accepted`. Without a test command run the others and say that tests
were not run.

A fix may touch files the plan doesn't list if a finding or gap row needs it. Add
every fix, with its finding and files, to `implementation-report.md`. If it
changes a contract or behaviour the plan describes, amend the plan first, as for a
**design** finding in section 2.

## 1. Code

- **multi:** follow the plan's "Agent routing". One
  `sdd-engineering:implementer` per group of dependent steps; parallel ones only
  for groups whose files do not overlap, launched in one message.
- **single:** run the steps yourself under the plan's constraints and skills:
  after each step its Verify command. Never invent a test command. At the end write
  an Implementation Report with the sections Steps (with `Covers` and test names),
  Files changed, Skills applied, Verification, Plan deviation, Not done.
- Append each Implementation Report to `<reports folder>/implementation-report.md`
  and mark its steps in `Steps`. `resume` skips the steps already `done`.
- `Plan deviation`, `blocked` or `Clarification needed`: stop and show it to the
  user. The fix goes to implementation-planner (how) or spec-creator (what), by
  hand.
- Then run the checks.

## 2. Architecture loop (at most 2 fix rounds)

Runs before the bug review: its fixes move code, so a bug review before them
would review code that no longer exists.

1. Snapshot `before`. Launch `architecture-review:architecture-reviewer`. Save
   its report as `<reports folder>/architecture-r0.md`. `PASS` → section 3.
2. Sort each finding:
   - **local** (a wrong import, a call through a boundary): one or two lines →
     fix it yourself; more → an implementer with the findings and the plan;
   - **design** (a step placed in the wrong layer, a contract that must change):
     `sdd-engineering:implementation-planner`, asked to amend only the affected
     steps; show them to the user; after their yes an implementer runs them;
   - **Nit**: one list to the user, fix now or accept.
3. Run the checks. Snapshot `after`. Launch the reviewer in re-review mode with the
   latest report and save the new one as `architecture-r<round>.md`. The next
   round's `before` is this round's `after`.
4. Still `FINDINGS` after round 2: ask the user: accept with a reason (goes to
   `Accepted`), replan by hand, or stop.

## 3. Bug review (at most 2 fix rounds)

No bug reviewer → write `Bug review: not run` to `Reports` and go to section 4.

1. Snapshot `before`. Run the reviewer the user named on the uncommitted changes,
   untracked files included. Ask for bugs and security problems with
   `file:line`, not style. Save each report as
   `<reports folder>/bugs-r<round>.md`, starting with `r0`.
2. Open each finding at its `file:line`. Fix the ones you can confirm in the code
   (one or two lines yourself, else an implementer); one you reject goes to the
   user with your evidence. Then run the checks.
3. If anything was fixed, snapshot `after` and run the reviewer again on
   `git diff <before> <after>`. The next round's `before` is this `after`.
4. Still a confirmed finding after round 2: ask the user, as in the architecture
   loop.
5. A reviewer that fails, refuses or stops early has not passed. Tell the user
   and offer another reviewer or accepting the gap with a reason.

## 4. Finish

1. Run the checks.
2. Show the diff stat and the commit message; commit after the user's yes. Stage
   the changed files by name.
3. Launch `sdd-engineering:plan-verifier`:
   - `COMPLETE` → set the spec to `Status: implemented`; commit after yes.
   - `GAPS` → an implementer with the gap rows, the checks, a new commit after
     yes, the verifier again on the same `BASE`. Still gaps after round 2: ask the user.
   - `UNVERIFIABLE` → show the user what could not be checked and why. The spec
     stays `approved` unless the user accepts each item with a reason; then
     record it in `Accepted`. An accepted item is still reported as
     `UNVERIFIABLE`.
4. Report: commits, the verdict as the verifier gave it, bug review (reviewer and
   result, or "not run"), and `Accepted` findings with reasons.
5. Tell the user that `/sdd-engineering:workflow-retro <slug>` gives a retro of the
   run. Only the user can start it.

## What each agent gets

| Agent | Give it |
|---|---|
| `sdd-engineering:implementer` | full plan text, spec path, its steps (or findings, or gap rows), the test command if the user gave it |
| `architecture-review:architecture-reviewer` | "uncommitted changes", plan path, the plan's architecture check command if any; re-review: the previous report path, the round number and both tree hashes as `before` and `after` |
| `sdd-engineering:implementation-planner` | plan path, spec path, mode, the design findings, "amend only these steps" |
| `sdd-engineering:plan-verifier` | spec path, plan path, `implementation-report.md` path, `BASE`, the test command if the user gave it, the `Accepted` lines |
