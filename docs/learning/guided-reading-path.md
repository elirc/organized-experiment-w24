# Guided Reading Path

## Step 1 — src/types/domain.ts
**Why read this:** It gives you the language of the whole system before you dive into behavior.
**What to look for:** `FeatureConfig`, `FeatureConfigVersion`, `FeatureRuleDocument`, and `EvaluationResult`.
**What to trace:** This file is imported by `src/services/feature-config-service.ts`, `src/services/evaluation-service.ts`, and `src/components/feature-configs/evaluation-simulator.tsx`.
**What a junior would likely miss:** If these shared types drift, the route layer, service layer, and UI start telling different stories about the same entity.

## Step 2 — src/lib/data/mock-db.ts
**Why read this:** It shows the seed state and proves what data exists before any route runs.
**What to look for:** The seeded actors, configs, versions, and audit entries; `getMockDb()` and `resetMockDb()`.
**What to trace:** Called by `src/repositories/user-repository.ts`, `src/repositories/feature-config-repository.ts`, and `src/repositories/audit-repository.ts`.
**What a junior would likely miss:** Seed data is part of the learning surface here, not throwaway filler. It shapes the flows you see in the UI and tests.

## Step 3 — src/lib/auth/session.ts
**Why read this:** It is the first real gate in every API request.
**What to look for:** `resolveRequestActor()` and how it reads `x-demo-actor-id` before falling back to query params.
**What to trace:** Called by `src/lib/http/route-guard.ts`, which is then used by every route file under `src/app/api/feature-configs/`.
**What a junior would likely miss:** Identity resolution and authorization are separate concerns even when the implementation is intentionally lightweight.

## Step 4 — src/lib/auth/permissions.ts
**Why read this:** It is the centralized RBAC policy for the app.
**What to look for:** `rolePermissions`, `hasPermission()`, and `assertPermission()`.
**What to trace:** Called by `src/lib/http/route-guard.ts`; the rejection path is visible from `tests/feature-platform.test.ts`.
**What a junior would likely miss:** Hiding buttons in React is not authorization.

## Step 5 — src/lib/validation/feature-config-schemas.ts
**Why read this:** It is the boundary that makes “JSON config” safe enough to reason about.
**What to look for:** `ruleConditionSchema.superRefine()`, `featureRuleDocumentSchema`, and `evaluationContextSchema`.
**What to trace:** Used by `src/services/feature-config-service.ts` and `src/services/evaluation-service.ts`.
**What a junior would likely miss:** The non-obvious logic is the operator/value refinement, not the string length checks.

## Step 6 — src/repositories/feature-config-repository.ts
**Why read this:** It shows the persistence boundary and where scoping is enforced.
**What to look for:** `listVersionsForConfig()`, `getActiveVersionForConfig()`, and the cloned return values.
**What to trace:** Called by `src/services/feature-config-service.ts` and `src/services/evaluation-service.ts`.
**What a junior would likely miss:** Returning mutable references from repositories makes later debugging miserable.

## Step 7 — src/services/feature-config-service.ts
**Why read this:** It is the main business-logic file for authoring and release management.
**What to look for:** `createConfig()`, `createVersion()`, `publishVersion()`, and `rollbackVersion()`.
**What to trace:** Called by route handlers in `src/app/api/feature-configs/**`; it calls repositories, `src/lib/validation/feature-config-schemas.ts`, `src/lib/cache/config-cache.ts`, and `src/services/audit-service.ts`.
**What a junior would likely miss:** The active-version pointer update and status updates are one transaction-shaped unit even in a mock-backed build.

## Step 8 — src/services/evaluation-service.ts
**Why read this:** It shows how live evaluation differs from config authoring.
**What to look for:** `loadActiveVersionForEvaluation()`, `evaluate()`, and `debugEvaluate()`.
**What to trace:** Called by `src/app/api/feature-configs/[featureConfigId]/evaluate/route.ts`; it calls `src/lib/cache/config-cache.ts`, `src/lib/runtime/evaluator.ts`, and `src/services/audit-service.ts`.
**What a junior would likely miss:** The service is responsible for loading the active snapshot, not the pure evaluator.

## Step 9 — src/lib/runtime/evaluator.ts
**Why read this:** It is the pure rule engine at the center of the product requirement.
**What to look for:** `readFieldValue()`, `matchesCondition()`, `computeStableBucket()`, and `evaluateFeatureRules()`.
**What to trace:** Called only by `src/services/evaluation-service.ts`, which is a good sign that the engine is isolated from HTTP and persistence.
**What a junior would likely miss:** The returned trace is as important as the chosen variant. Also, `computeStableBucket()` hashes `subjectKey:featureKey:versionId` (`evaluator.ts:47-56`). The bucket is stable only *within one version*. Every publish or rollback creates a new `versionId`, so users can move in or out of a percentage rollout even when the rules did not change. Running the evaluator directly (Node 22 `--experimental-strip-types`, which works because the file has only `import type`) on 1,000 subjects at a 20% rollout, with the feature key `checkout-upsell` (the same command as the README Check), showed this. Going from the seeded `ver-checkout-3` to a generated `ver-100` changed the variant for 268 of them. Going from `ver-100` to `ver-101` changed it for 22. The rolling hash mostly shifts every bucket by the small difference between the two ids.

## Step 10 — src/app/api/feature-configs/[featureConfigId]/versions/[versionId]/publish/route.ts
**Why read this:** It is a clean example of a thin route.
**What to look for:** Permission check first, params next, service call last.
**What to trace:** Calls `src/lib/http/route-guard.ts` and `src/services/feature-config-service.ts`; errors flow through `src/lib/http/api-response.ts`.
**What a junior would likely miss:** Good routes are boring because the interesting logic already moved elsewhere.

## Step 11 — src/hooks/use-feature-config-detail.ts
**Why read this:** It shows how the client cache boundary maps to the API boundary.
**What to look for:** The query key shape and the actor-aware fetch.
**What to trace:** Called by `src/components/feature-configs/feature-config-detail-view.tsx`; it calls `src/hooks/api-client.ts`.
**What a junior would likely miss:** The actor ID belongs in the query key because permissions change the response.

## Step 12 — src/components/feature-configs/feature-config-detail-view.tsx
**Why read this:** It shows how a complex page stays composed instead of turning into a giant component.
**What to look for:** How it delegates to `VersionTimeline`, `CreateVersionForm`, and `EvaluationSimulator`.
**What to trace:** Called by `src/app/feature-configs/[featureConfigId]/page.tsx`; it calls `src/hooks/use-feature-config-detail.ts` and the three child components.
**What a junior would likely miss:** The component is a composition layer, not the place for business rules.

## Step 13 — tests/feature-platform.test.ts
**Why read this:** It reveals what behavior the architecture treats as load-bearing.
**What to look for:** The four targeted tests around auth, validation, invalid transition, and scoping.
**What to trace:** It imports route handlers, schemas, repositories, services, and the mock DB reset helper.
**What a junior would likely miss:** A small test suite is still powerful when it targets the boundaries most likely to break in production.
