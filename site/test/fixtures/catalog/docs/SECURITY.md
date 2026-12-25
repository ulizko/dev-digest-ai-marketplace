# Security

A plugin's hooks and MCP servers run with the user's full privileges, outside the Claude Code sandbox. Claude Code permission rules don't restrict them. Review every plugin change as code that will run on someone else's machine.

## Permissions

- A plugin gets the least access that its task needs.
- `allowed-tools` in skills lists specific commands, such as `Bash(git status *)`, not `Bash`.
- `matcher` in hooks is limited to the tools it needs.
- The plugin's `README.md` states which files it reads and changes, which commands it runs, and what data it sends where.

## Secrets

- Secrets are forbidden in the repository: no tokens, passwords, keys or `.env` files. The repository is public, including its full history.
- Ask for user secrets through `userConfig` with `"sensitive": true`.
- Don't print secrets to stdout, logs or error messages.
- If a secret gets into a commit, revoke it immediately. Removing it from the file or the history isn't enough.

## Absolute paths

Absolute file paths are forbidden in plugins: they expose the author's username and disk layout, and they don't work on other machines. Instead of `/Users/<you>/...`, `/home/<you>/...` or `C:\...`, use:

| What you need | Variable |
| --- | --- |
| a plugin file | `${CLAUDE_PLUGIN_ROOT}` |
| plugin state and cache | `${CLAUDE_PLUGIN_DATA}` |
| a file in the user's project | `${CLAUDE_PROJECT_DIR}` |

The exception is a shebang, such as `#!/usr/bin/env bash`.

## Script review

The reviewer reads the whole diff, not just the pull request description. A secret or an absolute path blocks the merge.

Scripts, hooks and MCP servers:

- [ ] no `curl ... | sh`, `eval` or code downloaded at run time
- [ ] no obfuscated or encoded content
- [ ] shell variables are quoted, and hook input isn't inserted directly into commands
- [ ] network requests go only to the addresses listed in `README.md`
- [ ] versions of packages that MCP servers run are pinned

`SKILL.md` files and agents, because they are instructions that Claude follows:

- [ ] no reading of `~/.ssh`, `~/.aws`, `.env` or shell history without a clear need
- [ ] no sending of file contents to external addresses
- [ ] no instructions to hide actions from the user

## Responding to an unsafe release

An unsafe release contains a secret, malicious code or a vulnerability, or damages user data. Respond in this order:

1. **Revoke secrets** if any were in the release. Treat them as compromised.
2. **Stop the spread.** If there is a good version, do a [rollback](RELEASES.md#rollback). If there isn't, remove the plugin from `plugins` and add `"<name>": null` to `renames` in `marketplace.json`: the plugin is disabled for users once their marketplace updates.
3. **Delete the tag** of the unsafe version so that dependencies can't resolve to it. This is the only exception to the rule against changing tags. The `release tags` ruleset blocks deletion for everyone, so an admin sets it to **Disabled** in [repository settings](https://github.com/ulizko/dev-digest-ai-marketplace/settings/rules), deletes the tag, and sets it back to **Active**:

   ```bash
   git push origin --delete <name>--v<bad-version>
   ```

4. **Notify users** with a [GitHub Security Advisory](https://github.com/ulizko/dev-digest-ai-marketplace/security/advisories): affected versions, impact, and what to do. Auto-update is off by default, so the fix won't reach everyone by itself. Include the commands:

   ```bash
   claude plugin update <name>@dev-digest-ai-marketplace
   # or, if there is no good version:
   claude plugin uninstall <name>@dev-digest-ai-marketplace
   ```

   Users must then restart open sessions. Files of the old version stay in `~/.claude/plugins/cache/` for at least 14 days; users can delete them manually.
5. **Check dependent plugins** in this repository and release fixes for them.
6. **Record the cause** in the advisory, and add a check that would have caught the problem to the list above.

## Reporting a vulnerability

Don't open a public issue. Use [private reporting on GitHub](https://github.com/ulizko/dev-digest-ai-marketplace/security/advisories/new).
