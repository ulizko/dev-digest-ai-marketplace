# research-tools

> Draft (`0.x`): the report format may change.

The `researcher` agent answers one concrete question from the repository or from external sources. It returns a report with evidence, links and a list of what it could not find. Works in any repository.

## Install

```bash
claude plugin marketplace add ulizko/dev-digest-ai-marketplace
claude plugin install research-tools@dev-digest-ai-marketplace
```

In a session, type `@agent-research-tools:researcher` followed by your question.

## Access

Reads project files and git history, and makes requests through `WebSearch` and `WebFetch`. Has no `Write` or `Edit`.

Known limitation: the agent's `Bash` use is restricted by its instructions only, not enforced, because Claude Code ignores `hooks` in plugin agents. Your own `Bash` permission rules still apply.
