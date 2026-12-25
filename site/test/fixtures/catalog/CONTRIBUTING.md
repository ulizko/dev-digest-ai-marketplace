# Contributing

One pull request covers one plugin or one change. This page has everything you need to prepare a pull request; [PLUGIN-GUIDELINES.md](docs/PLUGIN-GUIDELINES.md) covers the reasons and the rare cases.

You need `git` and [Claude Code](https://code.claude.com/docs/en/setup). Write everything in the repository in English.

## 1. Create a branch

If you don't have write access, fork the repository first. Then branch from `main`:

```bash
git switch main && git pull
git switch -c <plugin-name>-<what-changes>
```

## 2. Lay out the files

```
plugins/<name>/
├── .claude-plugin/plugin.json   # required; nothing else goes in this folder
├── README.md                    # required
├── skills/<skill>/SKILL.md      # from here on, only what the plugin needs
├── agents/<agent>.md
├── hooks/hooks.json
├── scripts/                     # scripts for hooks and MCP servers
└── .mcp.json
```

The plugin's `README.md` explains what the plugin does, how to install and invoke it, which files it reads and changes, which commands it runs, and what it sends over the network.

A minimal `SKILL.md`:

```markdown
---
name: draft-message
description: Drafts a commit message from the staged diff. Use when the user asks for a commit message.
---

Instructions for Claude: steps, rules, output format.
```

Claude uses `description` to decide when to load the skill, so state both what it does and when to use it. An agent has the same header and lives in `agents/<agent>.md`.

In a session, invoke a skill with `/<plugin>:<skill>` and an agent with `@agent-<plugin>:<agent>`. Use the same names when you refer to a dependency's components.

## 3. Fill in the manifest

`plugins/<name>/.claude-plugin/plugin.json`:

```json
{
  "name": "example",
  "version": "0.1.0",
  "description": "What the plugin does and when to use it",
  "author": { "name": "Author Name" }
}
```

| Field | Required | Rule |
| --- | --- | --- |
| `name` | yes | kebab-case, same as the folder name; never changes after publication |
| `version` | yes | SemVer; a new plugin starts at `0.1.0`, and every content change bumps the version per [RELEASES.md](docs/RELEASES.md) |
| `description` | yes | one sentence |
| `author.name` | yes | your name or GitHub handle; `author.url` is optional |
| `dependencies` | no | plugins this one can't work without |

Add a new plugin to the `plugins` array in `.claude-plugin/marketplace.json` and to the Plugins table in `README.md`:

```json
{ "name": "example", "source": "./plugins/example" }
```

Don't add `version` to this entry.

## 4. Declare dependencies

```json
"dependencies": [
  { "name": "engineering-paved-path", "version": "^0.1.0" }
]
```

- Add a dependency only if the plugin doesn't work without it.
- Always set a version range.
- A plugin from this marketplace must already be in the catalog. The owner creates its release tag, so you don't need to do anything. Agree on a plugin from another marketplace in an issue first.
- Declare npm packages in `package.json` with a lockfile in the plugin folder, and external programs in the plugin's `README.md`.

## 5. Check your work

Run this from the repository root, in one terminal. `CLAUDE_CONFIG_DIR` points to a temporary folder, so your own Claude Code settings don't change:

```bash
claude plugin validate --strict .
claude plugin validate --strict ./plugins/<name>
git grep --untracked -nE '/(Users|home)/|[A-Z]:\\' -- plugins

export CLAUDE_CONFIG_DIR=$(mktemp -d)
claude plugin marketplace add ./
claude plugin install <name>@dev-digest-ai-marketplace
claude plugin list
claude plugin details <name>
unset CLAUDE_CONFIG_DIR
```

Expected result:

- both `validate` commands end with `✔ Validation passed`. Any `plugin directory` messages above that line, such as a missing `LICENSE` or icon, are about Anthropic's directory and can be ignored;
- `git grep` prints nothing: there are no absolute paths;
- `claude plugin list` shows the plugin and its dependencies as `enabled`;
- `claude plugin details` lists all your skills, agents and hooks.

Then try the plugin in a real session. Add one more `--plugin-dir` for each dependency:

```bash
claude --plugin-dir ./plugins/<name>
```

## 6. Open a pull request

Describe what changed and why, and add this checklist:

```markdown
- [ ] files follow the layout in CONTRIBUTING.md
- [ ] both `validate --strict` commands pass
- [ ] the plugin installs, and `claude plugin details` lists its components
- [ ] the plugin was tried in a session
- [ ] `version` is bumped (new plugin: `0.1.0`)
- [ ] a new plugin is added to `marketplace.json` and `README.md`
- [ ] the plugin README describes file, command and network access
- [ ] no secrets or absolute paths; docs/SECURITY.md is followed
```

Review is requested automatically from the owners in `CODEOWNERS`. A pull request can't be merged into `main` without their approval. After the merge, the owner makes the release per [RELEASES.md](docs/RELEASES.md).
