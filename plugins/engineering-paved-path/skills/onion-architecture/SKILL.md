---
name: onion-architecture
description: Use when adding, moving or reviewing backend code and deciding where a route, use case, database query, adapter or external call (git, HTTP API, LLM, queue, secrets) belongs, or when a route handler is about to query the database or call an SDK directly. Not for framework, ORM or SQL details.
---

# Onion architecture

Dependencies point inward. A route knows its service, a service knows its repository and ports, and only the edge knows SDKs and SQL.

```
route ──▶ service ──┬──▶ repository ──▶ database
 (HTTP)  (use case) ├──▶ port ◀── adapter (git, HTTP API, LLM, …)
                    └──▶ domain (pure functions and types)
composition root: creates repositories and adapters and hands them to services
```

The service may depend on the repository class itself. Add an interface for it only if the repository does so already, or a second implementation exists.

## The repository's own rules come first

Before you apply this skill, read what the repository says about its architecture: `AGENTS.md` or `CLAUDE.md` at the root and in the affected package, then the architecture documents they link to. Where they differ from this skill, they win.

Map the layers below to the folders the repository really uses. If a layer doesn't exist there, don't create it for a change that doesn't need it. Existing code that breaks a rule is legacy: don't copy it, and don't refactor it inside a change about something else.

## Layers

| Layer | Does | Must not |
|---|---|---|
| Route | validates input, resolves the caller, makes one call to a service, maps errors to responses | query the database, call an adapter, or import the ORM or an SDK |
| Service | use-case logic; gets its repository and ports from outside | import the web framework, the ORM or a concrete adapter |
| Repository | every query for its module; returns data | import the web framework, adapters or another module's service |
| Domain | pure functions and types | do any I/O: database, network, file system, process |
| Port | an interface for an external capability | contain concrete classes |
| Adapter | implements a port with an SDK or a CLI; may import the port and domain types | import routes, services or repositories |
| Composition root | creates adapters and lets tests replace them | contain business logic |

## Adding a capability

1. New external call: add a method to the port, implement it in the adapter, and add it to the test double.
2. New query: add a method to the module's repository.
3. Orchestration: a service method that calls the repository and the ports.
4. Route: validate, call the service method, return its result.
5. Tests: the service with test doubles and no I/O; the repository against a real database.

## Review checklist

- A new or changed route handler queries the database or calls an adapter instead of a service.
- The ORM or a database schema is imported outside the repository layer. Schema definitions, migrations and database setup are not violations.
- A service or route imports a concrete adapter instead of using the port.
- An SDK is imported outside its adapter.
- A port method was added without its test double.
- Domain code does I/O.
- A secret is read where it is used instead of coming from the composition root.
