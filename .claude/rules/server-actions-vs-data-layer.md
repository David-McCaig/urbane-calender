# Server Actions vs Server-Only Data Layer

Use the boundary that matches who calls the function. A Server Action is a public HTTP entry point callable from the client; a server-only data function is internal application code.

## Decision guide

### Use a Server Action when

- A Client Component or form must start a server-side mutation.
- The operation needs server-only credentials or APIs.
- The result should trigger `revalidatePath()` or `revalidateTag()`.

Put actions in `lib/actions/` and add `'use server'`. Treat every exported action like a public endpoint: validate client input, authenticate the user, authorize the operation, and return only safe data.

### Use a server-only data function when

- A Server Component, Server Action, or Route Handler needs to read data.
- Querying, authorization, or row-to-view-model mapping should be reused or kept out of a page.
- The browser does not need to invoke the function directly.

Put these functions in `lib/data/` and add `import 'server-only'`. Use the anon-key server Supabase client so RLS remains enforced, perform authorization close to the query, and return a minimal DTO rather than raw database or auth records.

## Default rule

```text
Client starts a mutation?       → Server Action
Server renders or reuses data?  → server-only data function
Client needs live shared data?  → lib/database/ browser function + RLS/realtime
```

Do not add `'use server'` to read helpers merely to keep them on the server. That exposes exported functions as Server Actions. Use `import 'server-only'` instead.

A Server Action may call the server-only data layer. Keep the action responsible for the request boundary and the data function responsible for data access.

## Examples

- `createInvitation(...)` from a client form → `lib/actions/membership.ts`
- `getCurrentAccountIdentity()` during layout rendering → `lib/data/account.ts`
- Fetching and assembling member rows for a server-rendered page → `lib/data/members.ts`

## Cross-references

- [Mutation strategy](mutation-strategy.md) — Server Actions versus browser database mutations
- [Supabase client strategy](supabase-client-strategy.md) — which client each layer uses
- [Multi-tenant auth](multi-tenant-auth.md) — RLS and service-client boundaries
