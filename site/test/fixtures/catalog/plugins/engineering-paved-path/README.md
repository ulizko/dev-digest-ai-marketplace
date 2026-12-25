# engineering-paved-path

> Draft (`0.x`): the set of skills and their names may change.

Shared Dev Digest engineering rules. Built for the `dev-digest` repository: the paths in the skills match its structure. Other plugins can depend on it.

| Skill | Purpose |
| --- | --- |
| `onion-architecture` | where routes, services, repositories and adapters live in `server/` and `reviewer-core/` |
| `ui-architecture` | where pages, components, hooks, strings and tests live in `client/` |
| `engineering-insights` | captures non-obvious learnings in the `INSIGHTS.md` of the package you worked on |

## Install

```bash
claude plugin marketplace add ulizko/dev-digest-ai-marketplace
claude plugin install engineering-paved-path@dev-digest-ai-marketplace
```

## Access

`engineering-insights` appends lines to `INSIGHTS.md` and keeps a temporary copy in `$TMPDIR`. No network requests, hooks or MCP servers.
