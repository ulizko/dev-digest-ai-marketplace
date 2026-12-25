# architecture-review

The `architecture-reviewer` agent checks a diff for architectural boundary violations only: layers, import direction, file placement, contracts between packages and the Next.js server/client boundary. It does not review bugs, security, tests or style.

## Which rules it uses

1. Your repository's rules: the documents you name, then `AGENTS.md`, `CLAUDE.md`, `ARCHITECTURE.md` and architecture pages in `docs/`.
2. Where those say nothing, the `onion-architecture`, `ui-architecture` and `nextjs-boundaries` skills from `engineering-paved-path`.

Your rules always win over the skills. The report names every rule it applied and says so if it found no architecture documents.

## Install

```bash
claude plugin marketplace add ulizko/dev-digest-ai-marketplace
claude plugin install architecture-review@dev-digest-ai-marketplace
```

This also installs `engineering-paved-path` (`^1.0.0`). If you already have `engineering-paved-path` 0.1.0, update both plugins.

## Use

In a session, type `@agent-architecture-review:architecture-reviewer`. It reviews uncommitted changes by default. You can also name:

- a base branch, to review committed changes;
- the architecture documents to use;
- an architecture check command to run, such as `npm run lint:boundaries`.

Don't start it with `claude --agent`: Claude Code doesn't preload the skills it needs that way, and the agent stops.

## Access

Reads files and git history. It runs a check command only if you name one. Has no `Write` or `Edit`. Makes no network requests of its own.

Known limitation: the agent's `Bash` use is restricted by its instructions only, not enforced, because Claude Code ignores `hooks` in plugin agents. Your own `Bash` permission rules still apply.

## Upgrade from 0.1.0

- The agent no longer contains rules or paths from the `dev-digest` repository.
- It no longer runs `./scripts/verify.sh --rules` by itself. Name the command if you want it.
