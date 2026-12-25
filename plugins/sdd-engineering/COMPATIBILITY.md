# Compatibility

**Minimum version: Claude Code 2.1.219.**

| Capability | Needs | Why the plugin uses it |
| --- | --- | --- |
| Version ranges for dependencies | 2.1.110 | installs matching versions of the three plugins it depends on |
| Dependency enforcement | 2.1.143 | a missing or mismatched dependency is reported instead of ignored |
| Subagents that start subagents, on by default | 2.1.219 | `spec-creator` starts `researcher` agents |

Dependencies alone would allow 2.1.110. Nested subagents raise the minimum. If they are turned off in your setup, `spec-creator` researches the questions itself and says so.

Developing the plugin: `claude plugin eval` needs 2.1.269. Run the evals from the root of the marketplace repository, so that the dependencies load too. The models are pinned so that results stay comparable between versions; the plugin's agents keep their own models.

```bash
claude plugin eval . --eval-dir plugins/sdd-engineering/evals --model claude-opus-5-6 --judge-model claude-haiku-5-5 --ablation none --scaffold --no-publish --allow-tools "Bash(git *)" "Bash(rg *)" "Bash(ls *)" Write Edit
```

## Other programs

- git
- a POSIX shell (`sh`) with `grep` and `sed`, for the hook and the snapshot script. On Windows, use Git Bash or WSL.
- Node.js 18 or later, only for `workflow-retro`

`workflow-retro` reads Claude Code's session transcripts. Their format isn't documented and can change, so a new Claude Code version can break this skill or make its numbers incomplete. The rest of the workflow doesn't depend on it.

## Dependencies

| Plugin | Range |
| --- | --- |
| `engineering-paved-path` | `^1.0.0` |
| `research-tools` | `^1.0.0` |
| `architecture-review` | `^1.0.0` |
