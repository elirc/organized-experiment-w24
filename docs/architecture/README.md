# Architecture Overview

This project is a mock-backed, production-shaped feature configuration platform. The UI lives in `src/app/page.tsx` and `src/app/feature-configs/[featureConfigId]/page.tsx`, but the behavior is owned lower in the stack by service files such as `src/services/feature-config-service.ts` and `src/services/evaluation-service.ts`.

Top-level layers:

- `src/app/`
  Route handlers such as `src/app/api/feature-configs/route.ts` and `src/app/api/feature-configs/[featureConfigId]/versions/[versionId]/publish/route.ts` form the REST API boundary. Page entry points such as `src/app/page.tsx` and `src/app/feature-configs/[featureConfigId]/page.tsx` mount the UI.
- `src/components/`
  Client UI lives here. `src/components/feature-configs/feature-config-dashboard.tsx` renders the catalog view, `src/components/feature-configs/feature-config-detail-view.tsx` composes the detail screen, and smaller components such as `src/components/feature-configs/evaluation-simulator.tsx` handle focused interactions.
- `src/hooks/`
  `src/hooks/use-feature-configs.ts` and `src/hooks/use-feature-config-detail.ts` keep API fetch logic out of components. `src/hooks/api-client.ts` injects the active actor header so auth simulation stays consistent.
- `src/lib/`
  Cross-cutting infrastructure lives here. Auth is in `src/lib/auth/session.ts` and `src/lib/auth/permissions.ts`, validation is in `src/lib/validation/feature-config-schemas.ts`, the runtime engine is in `src/lib/runtime/evaluator.ts`, and the cache seam is in `src/lib/cache/config-cache.ts`.
- `src/services/`
  Application business logic lives here. `src/services/feature-config-service.ts` owns create, publish, and rollback flows. `src/services/evaluation-service.ts` owns active snapshot loading, cached evaluation, and debug audit logging.
- `src/repositories/`
  `src/repositories/feature-config-repository.ts`, `src/repositories/audit-repository.ts`, and `src/repositories/user-repository.ts` isolate persistence-shaped access. They currently read from `src/lib/data/mock-db.ts`, but the call sites already look like production repository consumers.
- `src/types/`
  Shared domain contracts live in `src/types/domain.ts`. These types are used by routes, services, repositories, and UI to keep the model consistent.
- `prisma/`
  `prisma/schema.prisma` shows the intended PostgreSQL model for a real deployment even though the current runtime uses mock data per the project constraint.
- `tests/`
  `tests/feature-platform.test.ts` contains the targeted learning tests for auth rejection, validation failure, invalid state transition, and repository scoping.

The important architectural shape is request flow, not folder count: route handlers stay thin, validation happens at the boundary, services own business rules, repositories own data access, and the evaluator stays pure enough to explain why a rule matched.
