# Changelog

## 1.1.0

- `spec-creator` finishes a spec only when every mandatory requirement has an acceptance criterion or a measurable limit. Each goal in the spec now names what covers it. If a requirement has nothing, the agent asks about it, or returns `Spec not finished` and lists it.
- Specs approved with an earlier version stay valid.

## 1.0.1

- `workflow-retro` starts only when the user runs `/sdd-engineering:workflow-retro`. Claude can no longer start it on its own.

## 1.0.0

First release.

- Agents: `spec-creator`, `implementation-planner`, `implementer`, `plan-verifier`.
- Skills: `run-plan`, `spec-review`, `workflow-retro`, `engineering-insights` (moved from `engineering-paved-path` 0.1.0).
- A hook that blocks git history and discard commands inside `implementer`.
