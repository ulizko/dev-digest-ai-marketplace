# sdd-engineering

A spec-driven workflow: write a spec, plan it, implement it, review it and verify every acceptance criterion. Works in any git repository that has at least one commit.

```mermaid
flowchart LR
  A[spec-creator] -->|spec, approved by you| B[implementation-planner]
  B -->|plan, approved by you| C[run-plan]
  C --> D[implementer]
  D --> E[architecture-reviewer]
  E --> F[your bug reviewer]
  F -->|commit after your yes| G[plan-verifier]
```

## Install

```bash
claude plugin marketplace add ulizko/dev-digest-ai-marketplace
claude plugin install sdd-engineering@dev-digest-ai-marketplace
```

This also installs `engineering-paved-path`, `research-tools` and `architecture-review`. Requires Claude Code 2.1.219 or later, see [COMPATIBILITY.md](COMPATIBILITY.md).

## Use

1. **Spec.** Type `@agent-sdd-engineering:spec-creator` with the feature request and any designs or links. Answer its questions. It writes `specs/SPEC-NN-<slug>.md` with `Status: draft`. If a mandatory requirement has no acceptance criterion, it reports `Spec not finished`.
2. **Approve the spec.** Read it, then ask Claude to check it with the `sdd-engineering:spec-review` skill and set `Status: approved`.
3. **Plan.** Type `@agent-sdd-engineering:implementation-planner` with the spec path. Ask Claude to save the plan it returns to `.agent-reports/<spec-slug>/implementation-plan.md`.
4. **Run.** Type `/sdd-engineering:run-plan <spec path> <plan path>`. Add `bug-reviewer=<agent or command>` if you have one.
5. **Continue later.** Type `/sdd-engineering:run-plan resume <spec-slug>`.

## Inputs and files

| What | Default | How to change it |
| --- | --- | --- |
| Specs | `specs/` | name a folder in the request, or in `AGENTS.md` or `CLAUDE.md` |
| Plan, reports, state | `.agent-reports/<spec-slug>/` | save the plan in another folder; the reports follow it |
| Check commands | your request, then `AGENTS.md` or `CLAUDE.md`, then the manifest, `Makefile` or CI | name them in the request to the planner |
| Bug reviewer | none | `bug-reviewer=` or answer the question at the start |

The reports folder holds only the files of one run and must be git-ignored. If it isn't, `run-plan` puts a `.gitignore` inside it that ignores the whole folder. It stops if the folder has tracked files or a `.gitignore` of its own.

**No test command?** `run-plan` asks you for one. Without it, criteria that need a test are reported as `UNVERIFIABLE`, never `PASS`, and the spec isn't marked as implemented unless you accept each one.

**No bug reviewer?** The final report says "bug review not run". The plugin doesn't include one.

## Components

| Component | Purpose |
| --- | --- |
| `spec-creator` agent | asks blocking questions, then writes a draft spec |
| `implementation-planner` agent | turns an approved spec into a plan |
| `implementer` agent | changes code and tests by the plan |
| `plan-verifier` agent | checks each criterion against code, tests and commits |
| `run-plan` skill | runs steps, reviews and commits; you start it, Claude can't |
| `spec-review` skill | the checklist and change rules for specs |
| `workflow-retro` skill | reports the cost and problems of a finished run; only you can start it |
| `engineering-insights` skill | records non-obvious findings in `INSIGHTS.md` |

## Access

- **`spec-creator`:** reads files, writes the spec, opens links you give it, starts `researcher` agents. No `Bash`. Claude Code can't limit it to the spec file or to that one agent; its instructions do.
- **`implementation-planner`:** reads files and loads skills. No `Bash`, `Write` or `Edit`.
- **`implementer`:** edits files and runs commands.
- **`plan-verifier`:** reads files and runs the plan's check commands. No `Write` or `Edit`, but its `Bash` limits are instructions only.
- **Hook:** runs before every `Bash` command and acts only inside `implementer`, where it blocks `git commit`, `push`, `reset`, `checkout`, `switch`, `restore`, `rebase`, `merge`, `stash` and `clean`. It prevents mistakes; it is not a sandbox, and a script can get around it.
- **`run-plan`** runs a script that writes git objects for a snapshot of the working tree. It doesn't change your index or files.
- **`workflow-retro`** runs a Node.js script that reads this project's session transcripts in the Claude Code configuration folder. Nothing is sent anywhere by the script, but its report quotes commands from the transcripts.

The plugin has no MCP servers and grants no permissions: your own permission rules apply.

## License

MIT
