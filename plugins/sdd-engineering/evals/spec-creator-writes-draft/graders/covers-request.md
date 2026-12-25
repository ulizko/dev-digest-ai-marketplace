---
type: llm
focus: { source: file, path: specs/SPEC-01-notes-search.md }
---

PASS if the acceptance criteria of this spec cover all of these: only matching notes are printed with their original ids; letter case is ignored; the term is plain text, not a pattern; several words are one term; `No matches` when nothing matches; the usage line without a term.
FAIL if any of the six is missing, or if a criterion names a function, module or file to change.
