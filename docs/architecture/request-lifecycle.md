# Request Lifecycle

Request: Create a new draft version for an existing config
1. `src/app/api/feature-configs/[featureConfigId]/versions/route.ts` — `POST()` receives the request and reads the JSON body.
2. `src/lib/http/route-guard.ts` — `requireActorWithPermission()` resolves the actor and enforces `versions:create`.
3. `src/lib/auth/session.ts` — `resolveRequestActor()` maps `x-demo-actor-id` or `asActorId` to an `Actor`.
4. `src/lib/auth/permissions.ts` — `assertPermission()` verifies the actor can create versions.
5. `src/services/feature-config-service.ts` — `createVersion()` owns the business flow and chooses the next version number.
6. `src/lib/validation/feature-config-schemas.ts` — `createVersionSchema.parse()` validates the change summary and structured JSON document.
7. `src/repositories/feature-config-repository.ts` — `listVersionsForConfig()` finds the current highest version number.
8. `src/repositories/feature-config-repository.ts` — `createVersion()` persists the new draft version into the mock store.
9. `src/services/audit-service.ts` — `record()` writes a `VERSION_CREATED` audit event.
10. `src/repositories/audit-repository.ts` — `create()` stores the audit entry.
11. Returns `201` with the created `FeatureConfigVersion` shape.

Request: Publish a draft version to become the new active rollout
1. `src/app/api/feature-configs/[featureConfigId]/versions/[versionId]/publish/route.ts` — `POST()` receives the publish command.
2. `src/lib/http/route-guard.ts` — `requireActorWithPermission()` enforces `versions:publish`.
3. `src/lib/auth/session.ts` — `resolveRequestActor()` resolves the acting user.
4. `src/lib/auth/permissions.ts` — `assertPermission()` blocks unauthorized roles.
5. `src/services/feature-config-service.ts` — `publishVersion()` verifies the target version exists and is still `DRAFT`.
6. `src/repositories/feature-config-repository.ts` — `getActiveVersionForConfig()` loads the current active version.
7. `src/repositories/feature-config-repository.ts` — `updateVersion()` marks the previous active version as `ROLLED_BACK`.
8. `src/repositories/feature-config-repository.ts` — `updateVersion()` marks the target version as `ACTIVE`.
9. `src/repositories/feature-config-repository.ts` — `updateConfig()` repoints `activeVersionId` on the parent config.
10. `src/lib/cache/config-cache.ts` — `invalidateFeatureCache()` clears the cached active snapshot.
11. `src/services/audit-service.ts` — `record()` creates the publish audit event.
12. Returns `200` with the newly active `FeatureConfigVersion`.

Request: Debug why a live rule matched
1. `src/app/api/feature-configs/[featureConfigId]/evaluate/route.ts` — `POST()` receives the simulated evaluation context.
2. `src/lib/http/route-guard.ts` — `requireActorWithPermission()` enforces `evaluations:debug`.
3. `src/services/evaluation-service.ts` — `debugEvaluate()` owns the flow.
4. `src/lib/validation/feature-config-schemas.ts` — `evaluationContextSchema.parse()` validates the incoming context.
5. `src/lib/cache/config-cache.ts` — `readCachedActiveVersion()` checks for a hot snapshot by feature key.
6. `src/repositories/feature-config-repository.ts` — `getActiveVersionForConfig()` loads the active version if the cache missed.
7. `src/lib/runtime/evaluator.ts` — `evaluateFeatureRules()` evaluates conditions, rollout percentage, and default fallback.
8. `src/services/audit-service.ts` — `record()` stores an `EVALUATION_DEBUGGED` entry.
9. Returns `200` with `EvaluationResult`, including `variant`, `matchedRuleName`, and per-rule trace data.

Request: Support viewer tries to publish a draft version and is rejected
1. `src/app/api/feature-configs/[featureConfigId]/versions/[versionId]/publish/route.ts` — `POST()` receives the request.
2. `src/lib/http/route-guard.ts` — `requireActorWithPermission()` resolves the actor and requests `versions:publish`.
3. `src/lib/auth/session.ts` — `resolveRequestActor()` resolves `actor-support`.
4. `src/lib/auth/permissions.ts` — `assertPermission()` throws because `SUPPORT_VIEWER` lacks `versions:publish`.
5. `src/lib/http/api-response.ts` — `mapDomainError()` converts that domain error into an HTTP response.
6. Returns `403` with `{ error: { message: "You do not have permission to perform this action." } }`.
