# Flow Traces

## Flow: Create a config shell from the dashboard
1. `src/app/page.tsx` — renders `FeatureConfigDashboard`.
2. `src/components/feature-configs/feature-config-dashboard.tsx` — mounts `CreateConfigForm`.
3. `src/components/feature-configs/create-config-form.tsx` — button click fires a React Query mutation using `apiFetch()`.
4. `src/hooks/api-client.ts` — sends `POST /api/feature-configs` with `x-demo-actor-id`.
5. `src/app/api/feature-configs/route.ts` — `POST()` handles the request.
6. `src/lib/http/route-guard.ts` — `requireActorWithPermission()` enforces `configs:write`.
7. `src/lib/auth/session.ts` — `resolveRequestActor()` resolves the actor.
8. `src/lib/auth/permissions.ts` — `assertPermission()` authorizes the mutation.
9. `src/services/feature-config-service.ts` — `createConfig()` validates input and creates the config shell.
10. `src/lib/validation/feature-config-schemas.ts` — `createFeatureConfigSchema.parse()` validates the payload.
11. `src/repositories/feature-config-repository.ts` — `getByKey()` prevents duplicate keys.
12. `src/repositories/feature-config-repository.ts` — `createConfig()` persists the new config.
13. `src/services/audit-service.ts` — `record()` creates the audit event.
14. `src/repositories/audit-repository.ts` — `create()` stores the audit event.
15. Returns the created config; `CreateConfigForm` invalidates the `["feature-configs"]` query.

## Flow: Publish a draft version
1. `src/app/feature-configs/[featureConfigId]/page.tsx` — renders `FeatureConfigDetailView`.
2. `src/components/feature-configs/feature-config-detail-view.tsx` — renders `VersionTimeline`.
3. `src/components/feature-configs/version-timeline.tsx` — publish button calls a mutation for one `version.id`.
4. `src/hooks/api-client.ts` — sends `POST /api/feature-configs/[featureConfigId]/versions/[versionId]/publish`.
5. `src/app/api/feature-configs/[featureConfigId]/versions/[versionId]/publish/route.ts` — `POST()` handles the command.
6. `src/lib/http/route-guard.ts` — `requireActorWithPermission()` enforces `versions:publish`.
7. `src/services/feature-config-service.ts` — `publishVersion()` verifies the version is still `DRAFT`.
8. `src/repositories/feature-config-repository.ts` — `getActiveVersionForConfig()` loads the current active version.
9. `src/repositories/feature-config-repository.ts` — `updateVersion()` demotes the current active version to `ROLLED_BACK`.
10. `src/repositories/feature-config-repository.ts` — `updateVersion()` promotes the target version to `ACTIVE`.
11. `src/repositories/feature-config-repository.ts` — `updateConfig()` repoints `activeVersionId`.
12. `src/lib/cache/config-cache.ts` — `invalidateFeatureCache()` clears the cached live snapshot.
13. `src/services/audit-service.ts` — `record()` writes a `VERSION_PUBLISHED` audit entry.
14. `src/components/feature-configs/version-timeline.tsx` — invalidates both the detail and dashboard queries so the UI reflects the new active version.

## Flow: Permission rejection on publish
1. `tests/feature-platform.test.ts` — creates a request as `actor-support` and calls the publish route directly.
2. `src/app/api/feature-configs/[featureConfigId]/versions/[versionId]/publish/route.ts` — `POST()` starts request handling.
3. `src/lib/http/route-guard.ts` — `requireActorWithPermission()` resolves the actor and asks for `versions:publish`.
4. `src/lib/auth/session.ts` — `resolveRequestActor()` returns the `SUPPORT_VIEWER` actor.
5. `src/lib/auth/permissions.ts` — `assertPermission()` throws `FORBIDDEN:versions:publish`.
6. `src/lib/http/api-response.ts` — `mapDomainError()` converts that domain error into a `403`.
7. Returns the rejection before `featureConfigService.publishVersion()` is called.

## Flow: Evaluate the active rule set and explain why it matched
1. `src/components/feature-configs/evaluation-simulator.tsx` — button click parses the local JSON and calls a mutation.
2. `src/hooks/api-client.ts` — sends `POST /api/feature-configs/[featureConfigId]/evaluate`.
3. `src/app/api/feature-configs/[featureConfigId]/evaluate/route.ts` — `POST()` handles the request.
4. `src/lib/http/route-guard.ts` — `requireActorWithPermission()` enforces `evaluations:debug`.
5. `src/services/evaluation-service.ts` — `debugEvaluate()` begins the evaluation flow.
6. `src/lib/validation/feature-config-schemas.ts` — `evaluationContextSchema.parse()` validates the request context.
7. `src/lib/cache/config-cache.ts` — `readCachedActiveVersion()` attempts a fast-path read.
8. `src/repositories/feature-config-repository.ts` — `getActiveVersionForConfig()` loads the active version on cache miss.
9. `src/lib/cache/config-cache.ts` — `writeCachedActiveVersion()` stores the snapshot for later requests.
10. `src/lib/runtime/evaluator.ts` — `evaluateFeatureRules()` computes condition traces, rollout bucketing, and the winning variant.
11. `src/services/audit-service.ts` — `record()` stores an `EVALUATION_DEBUGGED` audit entry.
12. `src/components/feature-configs/evaluation-simulator.tsx` — renders `matchedRuleName`, `variant`, and each `RuleTrace`.

## Flow: Reject an invalid rollback target
1. `tests/feature-platform.test.ts` — resolves the admin actor and calls `featureConfigService.rollbackVersion()`.
2. `src/services/feature-config-service.ts` — `rollbackVersion()` loads the target version through `ensureVersionExists()`.
3. `src/services/feature-config-service.ts` — the `if (targetVersion.status === "DRAFT")` guard rejects the transition.
4. Throws `INVALID_STATE:Draft versions cannot be rollback targets.` before any repository write occurs.
