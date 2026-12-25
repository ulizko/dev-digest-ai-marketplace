---
name: ui-architecture
description: Use when adding, moving or reviewing files in a React frontend and deciding where a page, component, hook, helper, constant, style, translated string or test belongs, how to name it, or when to promote a colocated component to shared. Not for React patterns, framework mechanics or test style.
---

# UI architecture

Colocate by default. Promote a file only when a second consumer exists.

## The repository's own rules come first

Before you apply this skill, read what the repository says about its structure: `AGENTS.md` or `CLAUDE.md` at the root and in the affected package, then the documents they link to. Where they differ from this skill, they win.

If nothing is written down, follow the folders and names that most of the existing code uses. Use the table below for what neither answers. Existing code that breaks a rule is legacy: don't copy it, and don't refactor it inside a change about something else.

## Placement

| What | Where |
|---|---|
| Page or route | thin: reads route parameters, may load the route's data on the server, renders one view; no business logic |
| Component used by one route | next to that route, in its private components folder |
| Part of one component | inside that component's folder |
| Component used by two or more routes, knows the domain | the shared components folder |
| Primitive with no data and no translations | the UI kit; text comes in as props |
| Server data hook | the shared data hooks folder, grouped by domain |
| HTTP call from the browser | the repository's API client; a separate one per backend is fine |
| Hook used by one component | that component's folder |
| Pure helper used across the app | the shared library folder |
| API types | from the generated or shared contract; if there is none, next to the API client |
| User-facing string | the translation files, if the repository has them |

## Component folder

```
FindingsPanel/
  FindingsPanel.tsx        # file name = component name
  index.ts                 # public export
  FindingsPanel.test.tsx   # next to the component
  constants.ts helpers.ts  # only when needed
```

Import a component through its folder, not its inner files.

## Promotion

1. One consumer: stay colocated, even if "it might be reused".
2. A second route needs it: move it to the shared components folder and update both imports in the same change.
3. No domain types, data hooks or translations: it may go to the UI kit instead.

## Review checklist

- Business logic or client-side data fetching inside a page file.
- A browser HTTP call that bypasses the repository's API client.
- A server data hook outside the shared hooks folder or a component's own folder.
- User-facing text hard-coded in a repository that translates its strings.
- One route's private component imported from another route; promote it instead.
- A shared component with one consumer; move it back next to that consumer.
- A new component or helper with logic but no test.
