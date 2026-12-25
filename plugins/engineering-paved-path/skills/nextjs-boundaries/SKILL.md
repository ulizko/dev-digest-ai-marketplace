---
name: nextjs-boundaries
description: Use when writing or reviewing Next.js App Router code that crosses the server/client boundary, such as adding 'use client', passing props from a Server Component to a Client Component, reading environment variables, or importing server-only code. Not for file placement (ui-architecture) or general React patterns (react-best-practices).
---

# Next.js server and client boundaries

In the App Router, a component is a Server Component unless its module, or a module that imports it, starts with `'use client'`.

## Rules

1. **`'use client'` marks an entry point, not one component.** Everything that module imports joins the client bundle, except Server Functions. Put the directive on the smallest interactive component, not on a page or layout.
2. **Client Components can't be `async`.** Load data in a Server Component and pass it down, or use the repository's client data library.
3. **Props that cross from server to client must be serializable.** Plain objects, arrays, strings, numbers, booleans, `Date`, `Map`, `Set`, promises and JSX are fine. Class instances and ordinary functions are not. Server Functions marked `'use server'` are the exception.
4. **A Client Component can't import a Server Component.** Pass it as `children` or another prop instead.
5. **Two kinds of environment variables reach the client bundle:** those that start with `NEXT_PUBLIC_`, and those listed under `env` in `next.config.*`, whatever their name. Never put a secret in either.
6. **Protect server-only modules.** A module that uses a secret, the database or the file system imports `server-only`, so importing it from client code fails the build.
7. **A Server Function is a public endpoint.** Check authentication, authorization and input inside it, even if the page that calls it is protected.
8. **Browser APIs run only in the browser.** Client Components also render on the server, so read `window` or `localStorage` in an effect or an event handler, not during render.

## Review checklist

- `'use client'` on a page or layout that needs interactivity in only one part.
- An `async` component in a client module.
- A class instance or an ordinary function passed from a Server Component to a Client Component.
- `process.env` in client code that reads a variable neither prefixed with `NEXT_PUBLIC_` nor listed under `env`.
- A secret under `env` in `next.config.*`.
- A module with secrets or database access that client code can import.
- A Server Function that trusts its caller or its input.
- `window`, `localStorage`, the current time or a random value used during render.
