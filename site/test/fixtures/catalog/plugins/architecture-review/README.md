# architecture-review

> Draft (`0.x`): the report format may change.

The `architecture-reviewer` agent checks a `dev-digest` diff for architectural boundary violations only: backend layers, file placement in `client/`, Next.js server/client boundaries and cross-package contracts. It does not review bugs, security, tests or style.

## Install

```bash
claude plugin marketplace add ulizko/dev-digest-ai-marketplace
claude plugin install architecture-review@dev-digest-ai-marketplace
```

This also installs `engineering-paved-path` (`^0.1.0`), whose skills define the rules the agent checks.

In a session, type `@agent-architecture-review:architecture-reviewer`. It reviews uncommitted changes by default; you can name a base branch instead.

## Access

Reads files and git history, and runs `./scripts/verify.sh --rules` if the script exists. Has no `Write` or `Edit`. Makes no network requests.

Known limitation: the agent's `Bash` use is restricted by its instructions only, not enforced, because Claude Code ignores `hooks` in plugin agents. Your own `Bash` permission rules still apply.
