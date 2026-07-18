# Build Journal

## Stage 1 — Project framing
Built: The project summary, stack choice, and first major decision are reflected in `src/app/page.tsx`.
Decision: Use structured JSON rule documents instead of hardcoded code branches or arbitrary JSON blobs.
Why: This keeps behavior dynamic while preserving validation, versioning, and explainability.

## Stage 2 — Domain and data model
Built: Shared contracts in `src/types/domain.ts`, mock persistence in `src/lib/data/mock-db.ts`, and the production-target schema in `prisma/schema.prisma`.
Decision: Keep a real relational model artifact even though runtime persistence is mocked.
Why: It teaches strong schema thinking without forcing local infrastructure.

## Stage 3 — Auth, permissions, and route guards
Built: `src/lib/auth/session.ts`, `src/lib/auth/permissions.ts`, and `src/lib/http/route-guard.ts`.
Decision: Use explicit guard functions instead of hiding auth in UI state.
Why: Backend permission enforcement is reviewable and testable.

## Stage 4 — Business logic, cache, and evaluation engine
Built: `src/services/feature-config-service.ts`, `src/services/evaluation-service.ts`, `src/lib/runtime/evaluator.ts`, and `src/lib/cache/config-cache.ts`.
Decision: Keep evaluation pure and let the service load active snapshots and audit events around it.
Why: It separates runtime logic from persistence and operational concerns.

## Stage 5 — UI and API composition
Built: REST routes under `src/app/api/feature-configs/`, dashboard UI in `src/components/feature-configs/feature-config-dashboard.tsx`, and detail UI in `src/components/feature-configs/feature-config-detail-view.tsx`.
Decision: Use React Query hooks in `src/hooks/` to keep components thin and route-aligned.
Why: This keeps request logic reusable and easy to trace.

## Stage 6 — Tests and learning docs
Built: `tests/feature-platform.test.ts` plus the docs in `docs/architecture/` and `docs/learning/`.
Decision: Prefer a small set of focused tests over broad shallow coverage in a mock-backed learning project.
Why: The highest-value failures here are permission leaks, invalid documents, bad transitions, and scoping bugs.

## Major Decision Log

### Decision: JSON rule documents vs hardcoded branches vs free-form blobs
Why it matters: This choice determines whether operators can change product behavior safely without a deploy.
Options:
- Hardcoded branches in TypeScript. Pro: simple at first. Con: every change is a deploy and rollback means redeploying code.
- Free-form JSON blobs. Pro: very flexible. Con: validation and debugging degrade quickly.
- Structured JSON documents validated by Zod. Pro: dynamic, reviewable, traceable, and testable.
Choice: Structured JSON documents in `src/types/domain.ts` plus `src/lib/validation/feature-config-schemas.ts`.
Why chosen: It preserves runtime flexibility without sacrificing schema discipline.
What junior/mid/senior notice differently: Junior sees configurability, mid-level notices maintainable boundaries, senior also notices rollback safety and operator trust.

### Decision: Mock repository runtime vs requiring a real database
Why it matters: The project is for learning, so local setup friction competes with reading the architecture.
Options:
- Require PostgreSQL and Prisma generation immediately. Pro: more realistic runtime. Con: higher local friction.
- Use mock repositories but still model the target database. Pro: easy to run and still teaches layering.
- Skip persistence modeling entirely. Pro: fastest scaffold. Con: teaches weak data-boundary habits.
Choice: Mock repositories in `src/repositories/*.ts` backed by `src/lib/data/mock-db.ts`, plus `prisma/schema.prisma` as the target model.
Why chosen: It lets the code stay production-shaped without forcing setup.
What junior/mid/senior notice differently: Junior notices faster onboarding, mid-level notices swap-ready boundaries, senior notices reduced accidental complexity for the teaching goal.

### Decision: Clone-based rollback vs reactivating historical rows
Why it matters: Rollback behavior affects audit accuracy and operational trust during incidents.
Options:
- Reactivate the old version row directly. Pro: fewer writes. Con: historical timeline becomes ambiguous.
- Delete the bad version. Pro: simple. Con: destroys audit history.
- Create a new active rollback clone that points back to the source version. Pro: preserves history and makes rollback explicit.
Choice: `rollbackVersion()` in `src/services/feature-config-service.ts` creates a new active version with `rollbackFromVersionId`.
Why chosen: It keeps rollback traceable and avoids rewriting history.
What junior/mid/senior notice differently: Junior sees “extra records,” mid-level sees clearer auditability, senior sees safer incident response semantics.

### Decision: Cache at the active-version snapshot seam
Why it matters: Evaluation requests happen more frequently than authoring requests.
Options:
- No cache. Pro: simplest. Con: repeated repository scans on the hot path.
- Cache whole evaluation results. Pro: very fast for repeat traffic. Con: higher invalidation complexity and context explosion.
- Cache active version snapshots per feature key. Pro: good performance gain with simple invalidation on publish/rollback.
Choice: `src/lib/cache/config-cache.ts` caches the active version snapshot keyed by feature key.
Why chosen: It improves the hot path without making invalidation too clever.
What junior/mid/senior notice differently: Junior notices speed, mid-level notices invalidation placement, senior worries about staleness and cache mutability.

## PR Slices

### Slice 1 — Domain contracts and mock persistence
Purpose: Establish the entities, seed data, and eventual relational model.
Files containing novel logic: `src/types/domain.ts`, `src/lib/data/mock-db.ts`, `prisma/schema.prisma`
Review focus:
- `src/lib/data/mock-db.ts` near the seeded versions: verify the seed stories actually exercise active, rolled back, and draft states.
- `prisma/schema.prisma` near `FeatureConfigVersion`: verify the unique constraint on `(featureConfigId, versionNumber)`.
Stronger-reviewer flag: A junior reviewer may accept seed data that never exercises rollback or draft behavior, which weakens the learning value.

### Slice 2 — Auth, permissions, and route guarding
Purpose: Centralize identity and authorization before any business flows are added.
Files containing novel logic: `src/lib/auth/session.ts`, `src/lib/auth/permissions.ts`, `src/lib/http/route-guard.ts`
Review focus:
- `src/lib/auth/session.ts` in `resolveRequestActor()`: verify the fallback order is clear and invalid actors fail closed.
- `src/lib/auth/permissions.ts` in `rolePermissions`: verify each role matches the product requirements.
Stronger-reviewer flag: A junior reviewer may approve UI-only role gating and miss that backend enforcement is the real control.

### Slice 3 — Versioning, publish, rollback, and audit
Purpose: Implement the operational core of the platform.
Files containing novel logic: `src/services/feature-config-service.ts`, `src/services/audit-service.ts`, `src/repositories/feature-config-repository.ts`
Review focus:
- `src/services/feature-config-service.ts` in `publishVersion()`: verify the previous active version is demoted and the config pointer is updated.
- `src/services/feature-config-service.ts` in `rollbackVersion()`: verify rollback clones history instead of mutating an old row.
- `src/repositories/feature-config-repository.ts` in `listVersionsForConfig()`: verify the scoping filter stays intact.
Stronger-reviewer flag: A junior reviewer may approve state changes that look correct in the UI but forgot cache invalidation or audit writes.

### Slice 4 — Evaluation engine and cache seam
Purpose: Add runtime rule evaluation with explainable traces and hot-path caching.
Files containing novel logic: `src/services/evaluation-service.ts`, `src/lib/runtime/evaluator.ts`, `src/lib/cache/config-cache.ts`
Review focus:
- `src/services/evaluation-service.ts` in `loadActiveVersionForEvaluation()`: verify only the active version is evaluated.
- `src/lib/runtime/evaluator.ts` in `evaluateFeatureRules()`: verify trace generation covers both failed and successful rules.
- `src/lib/cache/config-cache.ts` in `writeCachedActiveVersion()`: verify the cache stores clones rather than shared references.
Stronger-reviewer flag: A junior reviewer may approve a cache without asking how publish and rollback invalidate it.

### Slice 5 — UI composition, tests, and learning docs
Purpose: Expose the flows in a readable UI and capture the architectural lessons explicitly.
Files containing novel logic: `src/components/feature-configs/feature-config-dashboard.tsx`, `src/components/feature-configs/feature-config-detail-view.tsx`, `tests/feature-platform.test.ts`, `docs/architecture/request-lifecycle.md`
Review focus:
- `src/components/feature-configs/feature-config-detail-view.tsx` near the child-component composition: verify page orchestration stays separate from business logic.
- `tests/feature-platform.test.ts`: verify the chosen tests target auth, validation, transition safety, and scoping.
- `docs/architecture/request-lifecycle.md`: verify the traces match the real files and function names.
Stronger-reviewer flag: A junior reviewer may accept docs that sound right but do not actually match the code paths in the repository.
