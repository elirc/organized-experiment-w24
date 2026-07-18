# Auth And Permissions

Auth is intentionally explicit and lightweight in this codebase. Every API route resolves the acting user through `resolveRequestActor()` in `src/lib/auth/session.ts`, which reads `x-demo-actor-id` first and then falls back to the `asActorId` query string.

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

Session is verified in `src/lib/auth/session.ts` and the role check fires in `src/lib/http/route-guard.ts` before the request reaches handlers such as `src/app/api/feature-configs/[featureConfigId]/versions/[versionId]/publish/route.ts`.

There is no multi-tenancy in this implementation. That is a deliberate choice because the product described here reads like one internal platform managing one product surface, not many customer organizations. To add multi-tenancy later, the main changes would be:

- Add `tenantId` to `FeatureConfig`, `FeatureConfigVersion`, and `AuditEntry` in `prisma/schema.prisma`.
- Extend `Actor` or session context in `src/lib/auth/session.ts` to carry tenant membership.
- Add tenant scoping to every repository query in `src/repositories/feature-config-repository.ts` and `src/repositories/audit-repository.ts`.
- Include tenant-aware permission checks in `src/lib/auth/permissions.ts` or a new tenant policy module before service calls run.
