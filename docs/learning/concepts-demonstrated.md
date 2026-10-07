# Concepts Demonstrated

## Service layer
Where to look: `src/services/feature-config-service.ts` — `publishVersion()` and `rollbackVersion()` coordinate validation, state changes, cache invalidation, and audit logging.
Also see: `src/services/evaluation-service.ts` for the runtime-oriented service layer.
Risk if wrong: Route handlers become fat, state transitions scatter, and reviewers can no longer reason about business rules in one place.

## Repository pattern
Where to look: `src/repositories/feature-config-repository.ts` — `listVersionsForConfig()` and `updateConfig()` isolate persistence-shaped reads and writes.
Also see: `src/repositories/audit-repository.ts` for the same pattern on operational history.
Risk if wrong: Data access logic leaks into routes and services, which makes future Prisma adoption messy and scoping bugs easier.

## Zod validation boundary
Where to look: `src/lib/validation/feature-config-schemas.ts` — `ruleConditionSchema.superRefine()` and `createVersionSchema`.
Also see: `src/services/evaluation-service.ts` where `evaluationContextSchema.parse()` is applied before evaluation.
Risk if wrong: Invalid config JSON or malformed evaluation payloads reach deeper layers and fail unpredictably.

## Auth and session flow
Where to look: `src/lib/auth/session.ts` — `resolveRequestActor()` resolves the acting user from request metadata.
Also see: `src/lib/http/route-guard.ts` for how the session result is used in routes.
Risk if wrong: Requests may run as the wrong actor or bypass the intended auth simulation entirely.

## Role-based access control
Where to look: `src/lib/auth/permissions.ts` — `rolePermissions` and `assertPermission()`.
Also see: `src/app/api/feature-configs/[featureConfigId]/versions/[versionId]/publish/route.ts` for a concrete protected route.
Risk if wrong: Read-only roles can mutate live rollout state.

## State transitions
Where to look: `src/services/feature-config-service.ts` — `publishVersion()` and `rollbackVersion()` enforce valid version transitions.
Also see: `tests/feature-platform.test.ts` for the draft-rollback rejection case.
Risk if wrong: Historical versions can be corrupted and rollback becomes unsafe during incidents.

## Audit logging
Where to look: `src/services/audit-service.ts` — `record()` creates durable event shapes.
Also see: `src/services/evaluation-service.ts` for debug evaluation audit entries and `src/components/feature-configs/feature-config-detail-view.tsx` for how operators read that history.
Risk if wrong: You lose the evidence trail needed to understand who changed what and when.

## Runtime rule evaluation
Where to look: `src/lib/runtime/evaluator.ts` — `evaluateFeatureRules()` applies conditions and rollout bucketing.
Also see: `src/components/feature-configs/evaluation-simulator.tsx` for how the trace is surfaced to users.
Risk if wrong: The platform serves incorrect variants and cannot explain those decisions.
Known limit in this code: rollout buckets include the version id (`evaluator.ts:47-48`, `64`), so republishing the same rules can reshuffle who is inside a percentage rollout. See Step 9 of `guided-reading-path.md` for the measured effect. The schema also never checks that an operator suits its field (`feature-config-schemas.ts:31-54`). A `gte` condition on `user.plan` validates, then never matches, because `Number("premium")` is `NaN` (`evaluator.ts:38-41`). An `equals` condition with the number `5` against a text field never matches either, because the comparison is strict `===` (`31`).

## Caching the live snapshot
Where to look: `src/lib/cache/config-cache.ts` — `readCachedActiveVersion()`, `writeCachedActiveVersion()`, and `invalidateFeatureCache()`.
Also see: `src/services/evaluation-service.ts` and `src/services/feature-config-service.ts` for the read and invalidation call sites.
Risk if wrong: Evaluations either get slow from repeated scans or go stale because publish did not invalidate the snapshot.

## Config-driven architecture
Where to look: `src/types/domain.ts` — `FeatureRuleDocument`, `FeatureRule`, and `RuleCondition` define behavior as data.
Also see: `src/lib/validation/feature-config-schemas.ts` and `src/lib/runtime/evaluator.ts` for the validation and execution halves of that pattern.
Risk if wrong: Behavior becomes partly dynamic and partly hardcoded, which is the hardest state to maintain safely.
