---
max_turns: 20
timeout_seconds: 600
allowed_tools: [Agent, Read, Glob, Grep, Write, Edit, Skill]
---

Use the sdd-engineering:spec-creator agent to write the spec `specs/SPEC-01-notes-search.md` for this request. I have already answered its questions and can't say more than this, so it should write the draft now.

Add `notes search <term>` to the CLI. All of this is mandatory:
- It prints the notes whose text contains the term, in the `list` format, with their original ids and in the same order.
- Letter case doesn't matter. The term is plain text, not a pattern.
- If nothing matches, it prints exactly `No matches`.
- The results must feel trustworthy to the reader. I don't know yet how we would check that.
- Out of scope: fuzzy search, changes to `add`, `list` and the file format.

Reply with the agent's final output, unchanged.
