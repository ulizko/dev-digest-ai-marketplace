# engineering-paved-path

Shared engineering skills for TypeScript web projects. Other plugins in this marketplace depend on it.

| Skill | Use it for |
| --- | --- |
| `onion-architecture` | where routes, services, repositories and adapters belong in a backend |
| `ui-architecture` | where pages, components, hooks, strings and tests belong in a React frontend |
| `nextjs-boundaries` | the server/client boundary in the Next.js App Router |
| `react-best-practices` | components, hooks and state |
| `react-testing-library` | component and hook tests with Vitest |
| `fastify-best-practices` | routes, plugins, validation and errors in Fastify |
| `drizzle-orm-patterns` | schemas, queries, transactions and migrations with Drizzle |
| `postgresql-table-design` | tables, data types, indexes and constraints |
| `zod` | schema validation and type inference |
| `security` | OWASP Top 10:2025 for web applications |
| `mermaid-diagram` | diagrams in Markdown |

The two architecture skills read the repository's own `AGENTS.md`, `CLAUDE.md` and architecture documents first. Those rules win over the skill.

## Install

```bash
claude plugin marketplace add ulizko/dev-digest-ai-marketplace
claude plugin install engineering-paved-path@dev-digest-ai-marketplace
```

Claude loads a skill when a task needs it. To run one yourself, type `/engineering-paved-path:<skill>`.

## Access

The skills are instructions only. The plugin has no scripts, hooks, agents or MCP servers, makes no network requests, and grants no tool permissions. Some skills show commands such as `npx drizzle-kit migrate`; your own permission rules apply to them.

## Upgrade from 0.1.0

- `engineering-insights` is removed. It moves to the `sdd-engineering` plugin. Until that plugin is released, stay on `0.1.0` if you need the skill.
- `architecture-review` 0.1.0 needs `engineering-paved-path` 0.1.x. Update both plugins together.
- `onion-architecture` and `ui-architecture` no longer contain paths from the `dev-digest` repository.

## License

MIT. Some skills are modified copies of other MIT-licensed work; [LICENSE](LICENSE) lists the sources and authors.
