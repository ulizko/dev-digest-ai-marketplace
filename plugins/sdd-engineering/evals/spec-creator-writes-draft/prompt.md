---
max_turns: 20
timeout_seconds: 600
allowed_tools: [Agent, Read, Glob, Grep, Write, Edit, Skill]
---

Use the sdd-engineering:spec-creator agent to write the spec `specs/SPEC-01-notes-search.md` for this request. Everything is decided, there is nothing left to ask.

Add `notes search <term>` to the CLI:
- It prints the notes whose text contains the term, in the `list` format, with their original ids and in the same order.
- Letter case doesn't matter. The term is plain text, not a pattern.
- Several words after `search` are one term joined with single spaces.
- If nothing matches, it prints exactly `No matches`. A missing notes file counts as no notes and is not created.
- Without a term it prints the usage line, which now lists `search <term>` too.
- Out of scope: fuzzy search, highlighting, changes to `add`, `list`, the file format or exit codes.

Reply with the agent's short summary only.
