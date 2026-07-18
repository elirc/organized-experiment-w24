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
