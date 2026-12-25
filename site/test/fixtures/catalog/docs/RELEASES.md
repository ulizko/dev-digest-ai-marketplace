# Releases

Each plugin has its own version and its own tags.

## SemVer

| Change | When |
| --- | --- |
| MAJOR | a skill, agent or MCP tool is removed or renamed; a new required setting; incompatible behavior |
| MINOR | a new skill, agent, hook or optional setting |
| PATCH | a fix that doesn't change the interface |

Before `1.0.0`, incompatible changes bump MINOR.

Users get an update only when `version` in `plugin.json` changes. A commit without a new version doesn't reach them.

## Release

1. Bump `version` in `plugins/<name>/.claude-plugin/plugin.json` in the same pull request as the change.
2. After the merge, create a tag from an up-to-date `main`:

   ```bash
   git switch main && git pull
   claude plugin tag --dry-run ./plugins/<name>
   claude plugin tag --push ./plugins/<name>
   ```

The tag looks like `<name>--v<version>`. Never move or delete a published tag, except for an [unsafe release](SECURITY.md#responding-to-an-unsafe-release).

A release is available to users as soon as it is merged into `main`. The tag is needed for dependency version ranges and for rollback.

## Update

```bash
claude plugin update <name>@dev-digest-ai-marketplace
```

Users turn on auto-update themselves, see the [README](../README.md#update).

## Release channels

| Channel | Branch | Versions | For |
| --- | --- | --- | --- |
| stable | `main` | `1.3.0` | everyone |
| early | `next` | `1.4.0-beta.1` | people who agreed to test changes early |

Create `next` from `main` when there is something to test. Every change on it bumps the `beta` number. When the work is ready, merge it into `main` through a pull request with the final version, `1.4.0`. Dependencies with a range such as `^1.3.0` don't get `beta` versions.

Both branches use the same marketplace `name`, so a user can have only one channel at a time. To switch to `next`, remove the marketplace and add it again. This also uninstalls its plugins, so install them again:

```bash
claude plugin marketplace remove dev-digest-ai-marketplace
claude plugin marketplace add ulizko/dev-digest-ai-marketplace#next
claude plugin install <name>@dev-digest-ai-marketplace
```

To go back to stable, run the same commands without `#next`.

## Rollback

Roll forward: publish the old content under a new, higher version.

1. On a new branch, restore the content of the last good version:

   ```bash
   git rm -r plugins/<name>
   git checkout <name>--v<good-version> -- plugins/<name>
   ```

2. Set `version` higher than the broken one: if `1.3.0` is broken, use `1.3.1`.
3. Make a normal release.

## Renaming and removing a plugin

When you remove or rename an entry in `plugins`, add it to `renames` in `marketplace.json`:

```json
"renames": {
  "old-name": "new-name",
  "removed-plugin": null
}
```

Never delete old entries from `renames`: they migrate users who haven't updated in a long time.
