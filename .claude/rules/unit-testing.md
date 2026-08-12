# Unit Testing

Unit-test conventions for this Next.js App Router project. Preserve the existing Vitest and Testing Library stack.

## Location

Colocate a test that belongs to one source module beside that module:

```text
components/calender/mechanic-day-filter.tsx
components/calender/mechanic-day-filter.test.tsx

lib/calendar/slots.ts
lib/calendar/slots.test.ts
```

- Use `tests/integration/` for tests spanning multiple modules or complete server workflows.
- Use `tests/e2e/` for browser-level Playwright, Cypress, or equivalent tests.
- Keep shared setup, factories, mocks, and test utilities under `test/`.
- Do not introduce `__tests__` directories.

## Naming

- Match the source filename: `thing.ts` → `thing.test.ts`, `thing.tsx` → `thing.test.tsx`.
- Keep all tests for one source module in one test file. For example, tests for `lib/actions/light-speed.ts` belong in `lib/actions/light-speed.test.ts`.
- Use `.test.tsx` only when the test contains JSX; otherwise use `.test.ts`.

## Practices

- Test observable behavior and public contracts, not implementation details.
- Keep tests deterministic: mock network, time, randomness, and external services at their boundaries.
- Prefer Testing Library queries that reflect user behavior and accessible roles.
- Cover success, meaningful failure, and boundary cases without duplicating equivalent assertions.
- Use shared helpers only when they remove real repetition; keep one-off setup in the test file.
- Restore mocks and shared state between tests. Do not depend on test execution order.
- Add regression coverage for bug fixes and focused coverage for new behavior.
- Do not change production code solely to expose private implementation details to tests.

## Imports and commands

- Follow the project import convention: use `@/` across directories and relative imports only within the same feature directory.
- Run `npm test`, `npx tsc --noEmit`, and `npm run lint` after changing tests.
- Run integration or E2E suites when the change affects them and the required environment is available.
