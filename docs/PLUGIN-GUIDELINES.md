# Plugin guidelines

A reference with reasons and rare cases. For the step-by-step process, see [CONTRIBUTING.md](../CONTRIBUTING.md).

## Structure

```
plugins/<name>/
├── .claude-plugin/
│   └── plugin.json          # required; no other plugin files go here
├── README.md                # required
├── skills/<skill>/SKILL.md
├── agents/<agent>.md
├── hooks/hooks.json
├── scripts/                 # scripts for hooks and MCP servers
├── evals/                   # test cases for `claude plugin eval`
├── CHANGELOG.md             # a "## <version>" section per release, shown on the site
├── COMPATIBILITY.md         # minimum Claude Code version, if the plugin needs one; shown on the site
└── .mcp.json
```

Create only the folders you need.

- `skills/`, `agents/` and `hooks/` belong at the plugin root. They don't load from inside `.claude-plugin/`.
- `hooks`, `mcpServers` and `permissionMode` are ignored in plugin agents. A restriction set there has no effect.
- A `CLAUDE.md` at the plugin root isn't loaded. Write instructions as a skill.
- Write new commands as skills, not in `commands/`.
- Put scripts in `scripts/`, not `bin/`: `bin/` is added to `PATH`, and organization sync on claude.ai rejects plugins that have it.
- Don't use Git LFS: users would get pointer files instead of the content.

## Paths

A plugin is copied to a cache, so files outside its folder aren't available.

- Refer to the plugin's own files as `"${CLAUDE_PLUGIN_ROOT}/scripts/..."`, in quotes.
- Keep state and caches in `${CLAUDE_PLUGIN_DATA}`: `${CLAUDE_PLUGIN_ROOT}` changes with every version.
- Absolute paths are forbidden, see [SECURITY.md](SECURITY.md#absolute-paths).
- Don't use `../`. Share files between plugins with symlinks inside this repository.

## Manifest

`plugins/<name>/.claude-plugin/plugin.json`:

```json
{
  "name": "example",
  "version": "0.1.0",
  "description": "What the plugin does and when to use it",
  "author": { "name": "Author Name" }
}
```

This repository requires all four fields.

- `name` is kebab-case. It never changes after publication; use `displayName` to change the label.
- `version` is SemVer and is set only in `plugin.json`. Don't repeat it in `marketplace.json`.

## Catalog entry

In `.claude-plugin/marketplace.json`, the `plugins` array:

```json
{
  "name": "example",
  "source": "./plugins/example"
}
```

- `name` matches `name` in `plugin.json`.
- `source` is relative to the repository root and starts with `./`.
- For a plugin from another repository, set `sha`, not just `ref`: a branch or tag can be moved.

## Dependencies

Declare dependencies on other plugins in `plugin.json` with a version range:

```json
"dependencies": [
  { "name": "other-plugin", "version": "^1.2.0" }
]
```

- The range is resolved against `<name>--v<version>` tags, which the owner creates during a [release](RELEASES.md). If no tag matches, the current copy from `main` is installed; if its version is outside the range, the dependent plugin is disabled.
- A dependency from another marketplace needs that marketplace's name in `allowCrossMarketplaceDependenciesOn` in `marketplace.json`. Reviewers decide on this separately.
- npm packages: put `package.json` and a lockfile at the plugin root. Package install scripts don't run.
- List external programs (`jq`, `gh` and so on) in the plugin's `README.md`. A script must fail with a clear error when a program is missing.
