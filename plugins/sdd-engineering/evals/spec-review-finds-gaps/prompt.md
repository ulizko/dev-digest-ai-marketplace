---
max_turns: 8
allowed_tools: [Skill, Read, Glob, Grep]
---

Is this spec ready to be approved? Say which acceptance criteria fail and why.

# Spec: Export orders
Spec ID: SPEC-04
Status: draft
Supersedes: none

## Problem and user
Accountants copy orders by hand.
## Goals / Non-goals
Goal: export orders. Non-goal: scheduled exports.
## User stories
US-1: As an accountant, I want to export orders, so that I can import them elsewhere. → AC-1, AC-2
## Acceptance criteria (EARS)
AC-1: WHEN the user clicks Export on the Orders screen, the system shall download a CSV file and show a success message. (observable: e2e test)
AC-2: The export shall be fast.
### Traceability
| AC | Story | Edge cases | NFR |
|---|---|---|---|
| AC-1 | US-1 | — | — |
## Edge cases
EC-1: No orders. [NEEDS CLARIFICATION: empty file or a message?]
## Non-functional requirements
None beyond existing defaults
## Inputs and provenance
Orders from the database.
## Untrusted inputs
None
## Open questions
- [NEEDS CLARIFICATION: empty file or a message?] (Edge cases)
