# Load-Bearing Files

## src/services/feature-config-service.ts
- What it does: Owns config creation, draft versioning, publish, and rollback state transitions.
- What calls it: `src/app/api/feature-configs/route.ts`, `src/app/api/feature-configs/[featureConfigId]/versions/route.ts`, `src/app/api/feature-configs/[featureConfigId]/versions/[versionId]/publish/route.ts`, `src/app/api/feature-configs/[featureConfigId]/versions/[versionId]/rollback/route.ts`.
- What it calls: `src/lib/validation/feature-config-schemas.ts`, `src/repositories/feature-config-repository.ts`, `src/services/audit-service.ts`, `src/lib/cache/config-cache.ts`.
- What would break or become insecure if this file were wrong: Live version transitions would drift from audit history, cache state, or the parent config pointer.
- What a junior engineer would likely miswrite here: They would update the target version to `ACTIVE` and forget to demote the previous active version or invalidate the cache.

## src/services/evaluation-service.ts
- What it does: Loads the active version, validates runtime context, applies the rule engine, and records debug audit events.
- What calls it: `src/app/api/feature-configs/[featureConfigId]/evaluate/route.ts`.
- What it calls: `src/lib/cache/config-cache.ts`, `src/lib/validation/feature-config-schemas.ts`, `src/repositories/feature-config-repository.ts`, `src/lib/runtime/evaluator.ts`, `src/services/audit-service.ts`.
- What would break or become insecure if this file were wrong: The simulator could evaluate stale data, the wrong config version, or invalid request context.
- What a junior engineer would likely miswrite here: They would let callers pick any version directly and accidentally blur the line between draft editing and live behavior.

## src/lib/runtime/evaluator.ts
- What it does: Computes condition matches, rollout bucketing, and the trace explaining the final variant.
- What calls it: `src/services/evaluation-service.ts`.
- What it calls: No repositories or HTTP modules; it stays pure on purpose.
- What would break or become insecure if this file were wrong: Users would see the wrong variant and operators would lose trust in the debug trace.
- What a junior engineer would likely miswrite here: They would stop at the first matching rule and discard the evidence for why other rules did not match.

## src/lib/validation/feature-config-schemas.ts
- What it does: Defines the Zod parsing boundary for config documents and evaluation payloads.
- What calls it: `src/services/feature-config-service.ts`, `src/services/evaluation-service.ts`, and `tests/feature-platform.test.ts`.
- What it calls: Zod only.
- What would break or become insecure if this file were wrong: Malformed config documents would reach the evaluator and fail in less understandable ways.
- What a junior engineer would likely miswrite here: They would validate only surface structure and skip operator/value compatibility checks.

## src/lib/http/route-guard.ts
- What it does: Resolves the actor and asserts permissions before route handlers continue.
- What calls it: Every route in `src/app/api/feature-configs/`.
- What it calls: `src/lib/auth/session.ts` and `src/lib/auth/permissions.ts`.
- What would break or become insecure if this file were wrong: Protected endpoints would either allow unauthorized changes or reject valid callers inconsistently.
- What a junior engineer would likely miswrite here: They would do auth after parsing the body or after touching services.

## src/repositories/feature-config-repository.ts
- What it does: Encapsulates config and version persistence-shaped access.
- What calls it: `src/services/feature-config-service.ts` and `src/services/evaluation-service.ts`.
- What it calls: `src/lib/data/mock-db.ts`.
- What would break or become insecure if this file were wrong: Data from one config could bleed into another config’s detail page or evaluation path.
- What a junior engineer would likely miswrite here: They would return direct references to in-memory objects and create spooky action at a distance.

## src/lib/data/mock-db.ts
- What it does: Seeds the learning environment with realistic actors, configs, versions, and audit history.
- What calls it: Every repository file plus `tests/feature-platform.test.ts` via `resetMockDb()`.
- What it calls: Shared domain types only.
- What would break or become insecure if this file were wrong: The app would have no consistent starting state, and tests would become order-dependent.
- What a junior engineer would likely miswrite here: They would mutate top-level exported arrays without a reset seam for tests.

## src/components/feature-configs/feature-config-detail-view.tsx
- What it does: Composes the version timeline, version creation form, audit panel, and evaluation simulator into one readable screen.
- What calls it: `src/app/feature-configs/[featureConfigId]/page.tsx`.
- What it calls: `src/hooks/use-feature-config-detail.ts`, `src/components/feature-configs/version-timeline.tsx`, `src/components/feature-configs/create-version-form.tsx`, `src/components/feature-configs/evaluation-simulator.tsx`.
- What would break or become insecure if this file were wrong: The UI would still render, but the teaching value of the codebase would collapse into one hard-to-review page.
- What a junior engineer would likely miswrite here: They would start moving auth, validation, or mutation rules into the component instead of keeping it orchestration-only.
