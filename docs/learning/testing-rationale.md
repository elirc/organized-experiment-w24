# Testing Rationale

`tests/feature-platform.test.ts` is intentionally small and boundary-focused because the current build uses mock persistence. The goal is to lock the behaviors most likely to cause production incidents when a real database is introduced.

Test: `support viewer cannot publish a draft version`
File: `tests/feature-platform.test.ts`
Why this matters: This verifies that the backend rejects a protected action even if the caller bypasses the UI. It protects against the classic bug where read-only users can still mutate state by calling the route directly.
What a more thorough production suite would add: Route tests for every protected endpoint, plus session-expiry and malformed-actor scenarios.

Test: `version schema rejects array values for non-in conditions`
File: `tests/feature-platform.test.ts`
Why this matters: Dynamic config systems fail dangerously when malformed JSON sneaks past the validation boundary and only crashes during live evaluation. This test keeps the rule-document contract honest.
What a more thorough production suite would add: Table-driven tests for every operator, plus fixtures that assert exact error messages returned by the API layer.

Test: `rollback rejects draft versions as rollback targets`
File: `tests/feature-platform.test.ts`
Why this matters: Rollback is a state transition, not just a write. This test guards against the operationally risky bug where an unfinished draft can become active during an incident response.
What a more thorough production suite would add: Publish-then-rollback lifecycle tests, concurrent publish simulations, and checks that audit entries and cache invalidation happen together.

Test: `repository scopes version lists to the requested config`
File: `tests/feature-platform.test.ts`
Why this matters: Data scoping bugs are easy to miss in CRUD systems because the UI still “looks” fine until someone notices mixed records. This test keeps the repository filter explicit.
What a more thorough production suite would add: End-to-end detail-page tests, database-level query assertions once Prisma is wired, and tenant-scoping tests if multi-tenancy is added later.

## Can these tests run as committed?

Not without extra setup. That should be known before you rely on them:
- The file uses `node:test` and `node:assert` (`tests/feature-platform.test.ts:1-2`), but `package.json` has no `test` script. The installed `vitest` dev dependency is not wired up either.
- The imported modules use the `@/` path alias (`tsconfig.json:21-22`), and `src/lib/cache/config-cache.ts` imports `server-only`. Plain `node --test` with type stripping resolves neither, so a runner needs alias support (for example `tsx`, or a Vitest config with the alias) plus installed dependencies.
- The pure rule engine is the exception. `src/lib/runtime/evaluator.ts` has only `import type` lines, so Node 22 can execute it directly with `--experimental-strip-types`. `docs/architecture/domain-model.md` has a no-install practice ladder built on that.

## Highest-value missing tests (each matches a verified behavior)

1. A request with **no** actor header or query acts as `actor-admin` (`src/lib/auth/session.ts:24`). Pin that, or change it.
2. A malformed body to `POST /api/feature-configs` returns 500, because `ZodError` is not mapped (`src/lib/http/api-response.ts:55`). The test should demand 400.
3. Rolling back to the currently `ACTIVE` version is accepted (`src/services/feature-config-service.ts:191-193`). Decide whether it should be.
4. The same subject at a 20% rollout can change variant after republishing identical rules, because the bucket hash includes `versionId` (`src/lib/runtime/evaluator.ts:47-48`).
5. A `SUPPORT_VIEWER` can read `auditTrail` through `GET /api/feature-configs/{id}`, although no role table entry grants it `audit:read` (see `docs/architecture/auth-and-permissions.md`).
