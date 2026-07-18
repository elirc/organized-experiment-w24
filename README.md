# Config-Driven Feature Platform

This repository is a production-style learning project for dynamic product behavior: versioned JSON configs, runtime rule evaluation, safe rollout, rollback, audit history, caching, and an admin UI that explains why a rule applied.

The app uses Next.js, TypeScript, Tailwind, Zod, and React Query. Per the project constraint, persistence is mock-backed through `src/lib/data/mock-db.ts` so you can study the architecture without setting up PostgreSQL locally. The intended production schema still lives in `prisma/schema.prisma`.

Key places to start:

- `src/services/feature-config-service.ts` for authoring, publish, and rollback rules
- `src/services/evaluation-service.ts` for runtime evaluation flow
- `src/lib/runtime/evaluator.ts` for the rule engine itself
- `docs/architecture/request-lifecycle.md` for end-to-end traces
- `docs/learning/guided-reading-path.md` for an ordered code-reading plan

Verification completed in this workspace:

- `npx tsc --noEmit`
- `npm run lint`

The tests in `tests/feature-platform.test.ts` were written and typechecked, but I did not run a dedicated test runner because this learning-mode project intentionally avoids adding more install/setup requirements.
