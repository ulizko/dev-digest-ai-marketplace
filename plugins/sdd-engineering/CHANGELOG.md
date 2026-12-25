# Changelog

## 1.0.1

- `workflow-retro` starts only when the user runs `/sdd-engineering:workflow-retro`. Claude can no longer start it on its own.

## 1.0.0

First release.

- Agents: `spec-creator`, `implementation-planner`, `implementer`, `plan-verifier`.
- Skills: `run-plan`, `spec-review`, `workflow-retro`, `engineering-insights` (moved from `engineering-paved-path` 0.1.0).
- A hook that blocks git history and discard commands inside `implementer`.
