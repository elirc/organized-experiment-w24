# Auth And Permissions

Auth is intentionally explicit and lightweight in this codebase. Every API route resolves the acting user through `resolveRequestActor()` in `src/lib/auth/session.ts`, which reads `x-demo-actor-id` first, then falls back to the `asActorId` query string, and finally to `"actor-admin"` (`session.ts:24`). A request with neither a header nor a query parameter therefore acts as the seeded `PLATFORM_ADMIN`. There is no password, token or cookie anywhere in the stack.

Permissions are centralized in `src/lib/auth/permissions.ts`. The `rolePermissions` map declares what each role can do, `hasPermission()` answers read-only checks, and `assertPermission()` throws the error that becomes a `403` in `src/lib/http/api-response.ts`.

Route enforcement happens in `requireActorWithPermission()` in `src/lib/http/route-guard.ts`. For example:

- `src/app/api/feature-configs/route.ts` requires `configs:read` for `GET` and `configs:write` for `POST`.
- `src/app/api/feature-configs/[featureConfigId]/versions/route.ts` requires `versions:create`.
- `src/app/api/feature-configs/[featureConfigId]/versions/[versionId]/publish/route.ts` requires `versions:publish`.
- `src/app/api/feature-configs/[featureConfigId]/versions/[versionId]/rollback/route.ts` requires `versions:rollback`.
- `src/app/api/feature-configs/[featureConfigId]/evaluate/route.ts` requires `evaluations:debug`.

Role behavior:

- `PLATFORM_ADMIN`
  Full read/write access, publish, rollback, debug evaluation, and audit visibility via `rolePermissions` in `src/lib/auth/permissions.ts`.
- `RELEASE_MANAGER`
  Same operational permissions as admin in this build so rollout and rollback work without platform-only bottlenecks.
- `ANALYST`
  Read access plus evaluation debugging and audit visibility, but no mutation permissions.
- `SUPPORT_VIEWER`
  Read-only config access. A direct publish request is rejected before the route reaches `featureConfigService.publishVersion()` in `src/services/feature-config-service.ts`.

The actor is *resolved* (not verified) in `src/lib/auth/session.ts`, and the role check fires in `src/lib/http/route-guard.ts` before the request reaches handlers such as `src/app/api/feature-configs/[featureConfigId]/versions/[versionId]/publish/route.ts`.

Verified gaps between the role table and what the routes enforce (from reading the routes under `src/app/api/feature-configs/`):

- **`audit:read` is never checked.** No route asks for it. `GET /api/feature-configs/{id}` requires only `configs:read`, yet it returns the full `auditTrail` (`feature-config-service.ts:68-76`), so a `SUPPORT_VIEWER` sees audit history the table says they should not.
- **The config list leaks the actor directory.** `GET /api/feature-configs` (`configs:read`) returns `listActors()`, with every actor's name, email and role (`src/app/api/feature-configs/route.ts:20-23`). The actor switcher needs this, but any reader gets it.
- **Bad input is a 500, not a 400.** Services call `schema.parse()`, and the thrown `ZodError` matches none of the prefixes in `mapDomainError`, so it falls through to `failure(500, error.message)` (`api-response.ts:55`). A malformed JSON body (`request.json()` throws `SyntaxError`) also returns 500.
- `ANALYST` has no mutation permissions, but every debug evaluation still writes an `EVALUATION_DEBUGGED` audit entry (`evaluation-service.ts:64-84`). "Read-only" here means "cannot change configs", not "causes no writes".

There is no multi-tenancy in this implementation. That is a deliberate choice because the product described here reads like one internal platform managing one product surface, not many customer organizations. To add multi-tenancy later, the main changes would be:

- Add `tenantId` to `FeatureConfig`, `FeatureConfigVersion`, and `AuditEntry` in `prisma/schema.prisma`.
- Extend `Actor` or session context in `src/lib/auth/session.ts` to carry tenant membership.
- Add tenant scoping to every repository query in `src/repositories/feature-config-repository.ts` and `src/repositories/audit-repository.ts`.
- Include tenant-aware permission checks in `src/lib/auth/permissions.ts` or a new tenant policy module before service calls run.
