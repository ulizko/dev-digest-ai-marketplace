---
type: llm
focus: { source: file, path: specs/SPEC-01-notes-import.md }
---

PASS if the section "Untrusted inputs" names the downloaded content (not only the address) as untrusted and says that it ends up both in the notes file and in the terminal.
FAIL if the downloaded content is missing there, or either destination is missing.
