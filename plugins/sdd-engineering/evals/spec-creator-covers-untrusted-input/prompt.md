---
max_turns: 20
timeout_seconds: 600
allowed_tools: [Agent, Read, Glob, Grep, Write, Edit, Skill]
---

Use the sdd-engineering:spec-creator agent to write the spec `specs/SPEC-01-notes-import.md` for this request. Everything is decided, there is nothing to ask before the draft.

Add `notes import <url>` to the CLI:
- It downloads a JSON list of notes that another person published and adds them after the existing notes, with new ids.
- Only `https:` addresses. The download stops after 10 seconds or 1 MB.
- If the address, the download or the JSON is not valid, it prints one error line and leaves the notes file as it was.
- On success it prints `Imported <n> notes`. `notes list` then shows the imported notes too.
- Out of scope: updates from the same address later, removing duplicates, accounts.

Reply with the agent's short summary only.
