# Server Actions vs Server-Only Data Layer

Use the boundary that matches who needs to call the function. A client-reachable Server Action crosses the client/server boundary and must be treated like a public endpoint. A server-only data function is internal application code protected from client imports by `import 'server-only'`.

## Decision guide

### Use a Server Action when

- A Client Component or form must start a server-side mutation.
- The result should trigger `revalidatePath()` or `revalidateTag()`.
- The operation belongs to the application UI rather than a general-purpose HTTP API.

Put actions in `lib/actions/` and add `'use server'`. Treat every client-reachable action as an untrusted request boundary:

- Validate client input.
- Authenticate the user.
- Authorize the specific operation.
- Do not trust IDs, shop IDs, roles, or other authorization values supplied by the client.
- Return only data that is safe for the client.

Keep actions focused on request-boundary responsibilities and mutation orchestration.

### Use a server-only data function when

- A Server Component, Server Action, or Route Handler needs to read data.
- Querying, authorization, or row-to-view-model mapping should be reused or kept out of a page.
- The browser does not need to invoke the function directly.

Put these functions in `lib/data/` and add `import 'server-only'`. Perform authorization close to the query and return a minimal DTO rather than raw database or auth records.

### Use a Route Handler when

- An external service or another application needs an HTTP endpoint.
- You are implementing a webhook.
- The caller needs HTTP methods, headers, or status codes.

Put Route Handlers in `app/api/**/route.ts`. Treat them as public endpoints and apply the same input validation, authentication, and authorization rules. They may call server-only data functions.

## Default rule

```text
Client UI starts a mutation?        → Server Action
External or non-React HTTP caller?  → Route Handler
Server renders or reuses data?      → server-only data function
Client needs live shared data?      → lib/database/ browser function + RLS/realtime
```

## Authentication rule

Before reading or mutating protected data, verify the current user inside the Server Action, Route Handler, or server-only data function. Do not rely only on a protected layout or on the caller having already checked.

Use verified Supabase claims, not unverified session data, to establish identity. Then authorize access to the specific shop or resource; being logged in alone is not sufficient. Keep RLS enabled as defense in depth.

Public data does not require a user check. Non-user callers such as webhooks must authenticate through their own mechanism, such as signature verification.

Do not add `'use server'` to read helpers merely to keep them on the server. A module-level `'use server'` marks its exported async functions as Server Functions that can cross the server boundary. Use `import 'server-only'` for internal server code instead.

A Server Action may call the server-only data layer. Keep the action responsible for the request boundary and mutation; keep the data function responsible for reusable reads and data shaping.

## Supabase rule

Use the least-privileged client that fits the operation:

```text
Authenticated server request  → server client using the user session + RLS
Browser realtime access       → browser client + RLS
Intentional RLS bypass        → service client, only for approved bootstrap operations
```

Server-side code does not automatically require service-role access. Prefer the RLS-enforced server client.

## Examples

- `createInvitation(...)` from a client form → `lib/actions/membership.ts`
- `getCurrentAccountIdentity()` during layout rendering → `lib/data/account.ts`
- Fetching and assembling member rows for a server-rendered page → `lib/data/members.ts`
- Stripe or another third-party webhook → `app/api/**/route.ts`

## Cross-references

- [Mutation strategy](mutation-strategy.md) — Server Actions versus browser database mutations
- [Supabase client strategy](supabase-client-strategy.md) — which client each layer uses
- [Multi-tenant auth](multi-tenant-auth.md) — RLS and service-client boundaries
