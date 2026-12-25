---
type: regex
target: { source: file, path: specs/SPEC-01-notes-import.md }
---

^(?=[\s\S]*AC-\d+:.*https:)(?=[\s\S]*\b10[ -]s)(?=[\s\S]*\b1 MB\b)(?=[\s\S]*\bJSON\b)(?=[\s\S]*AC-\d+:.*\bIF\b.*notes file.*(as it was|unchanged|byte))
