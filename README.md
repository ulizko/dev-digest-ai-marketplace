# dev-digest-ai-marketplace

A public plugin marketplace for [Claude Code](https://code.claude.com/docs/en/plugin-marketplaces).

Browse and search the plugins: https://ulizko.github.io/dev-digest-ai-marketplace/

## Install

```bash
claude plugin marketplace add ulizko/dev-digest-ai-marketplace
claude plugin install <plugin>@dev-digest-ai-marketplace
```

Plugins run code with your user privileges. Review a plugin before you install it: [docs/SECURITY.md](docs/SECURITY.md) explains what to look for.

## Update

Auto-update is off by default for third-party marketplaces. To turn it on, open `/plugin` in a session → **Marketplaces** → this marketplace. Or update a plugin manually:

```bash
claude plugin update <plugin>@dev-digest-ai-marketplace
```

In a session that is already open, run `/reload-plugins` after the update.

## Plugins

Plugins at version `0.x` are drafts.

| Plugin | What it provides | Depends on |
| --- | --- | --- |
| [engineering-paved-path](plugins/engineering-paved-path/README.md) | engineering skills for TypeScript web projects | — |
| [research-tools](plugins/research-tools/README.md) | researcher agent | — |
| [architecture-review](plugins/architecture-review/README.md) | architectural boundary review for any repository | `engineering-paved-path` |
| [sdd-engineering](plugins/sdd-engineering/README.md) | spec-driven workflow from a spec to verified commits | `engineering-paved-path`, `research-tools`, `architecture-review` |

## Repository layout

| Path | Purpose |
| --- | --- |
| `.claude-plugin/marketplace.json` | plugin catalog |
| `plugins/<name>/` | plugin source |
| [CONTRIBUTING.md](CONTRIBUTING.md) | how to add or change a plugin |
| [docs/PLUGIN-GUIDELINES.md](docs/PLUGIN-GUIDELINES.md) | structure, manifest, dependencies |
| [docs/SECURITY.md](docs/SECURITY.md) | permissions, secrets, script review, response to an unsafe release |
| [docs/RELEASES.md](docs/RELEASES.md) | SemVer, tags, updates, channels, rollback |
| [docs/SITE-SPEC.md](docs/SITE-SPEC.md) | how the catalog site works |
| [docs/COST-BASELINE.md](docs/COST-BASELINE.md) | what the `sdd-engineering` evals cost |
