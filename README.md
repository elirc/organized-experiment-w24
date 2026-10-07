# Config-Driven Feature Platform

> Snapshot note: this repo is an organized snapshot of the original code behind `elirc/w24`. `elirc/w24` is a later rework: it rewrites 13 tracked files (11 under `src/`, `tests/` and `tsconfig.json`, plus `.gitignore` and `package.json`), adds `src/lib/auth/security-boundary.test.ts` and an `astraupskill/` course, and keeps copies of the originals under `astraupskill/original/`. Its `docs/` match this repo. `elirc/w24` had no documentation refinement to port when this pass ran, so this repo was refined independently, against this code only. Everything below was checked against the files it cites, and the **Check** steps run without `npm install`.

This repository is a production-style learning project for dynamic product behavior: versioned JSON configs, runtime rule evaluation, safe rollout, rollback, audit history, caching, and an admin UI that explains why a rule applied.

The app uses Next.js, TypeScript, Tailwind, Zod, and React Query. Per the project constraint, persistence is mock-backed through `src/lib/data/mock-db.ts`, so you can study the architecture without setting up PostgreSQL locally. The intended production schema still lives in `prisma/schema.prisma`.

## Run it

```bash
npm install
npm run dev     # next dev, then open http://localhost:3000
```

- There is no login. The UI picks the acting user from the `?asActorId=` query string (`src/components/shell/actor-switcher.tsx:21`) and sends it as an `x-demo-actor-id` header (`src/hooks/api-client.ts:22`). With neither, the server acts as `actor-admin` (`src/lib/auth/session.ts:24`).
- The seed (`src/lib/data/mock-db.ts`) has four actors, one per role, and two configs: `checkout_upsell_banner` (v1 superseded, v2 active, v3 a draft) and `smart_search_ranking` (an active v1).
- Data lives in memory on `globalThis.__W24_MOCK_DB__` (`mock-db.ts:215-220`). It survives hot reloads and is lost on restart.

## Key places to start

- `src/services/feature-config-service.ts` for authoring, publish, and rollback rules
- `src/services/evaluation-service.ts` for runtime evaluation flow
- `src/lib/runtime/evaluator.ts` for the rule engine itself
- `docs/architecture/request-lifecycle.md` for end-to-end traces
- `docs/architecture/domain-model.md` for the version state machine, invariants and a hands-on ladder
- `docs/learning/guided-reading-path.md` for an ordered code-reading plan

## Feature trace in one paragraph: publish

`POST /api/feature-configs/{id}/versions/{versionId}/publish` calls `requireActorWithPermission(request, "versions:publish")` (`src/lib/http/route-guard.ts:16-22`) and then `publishVersion()` (`feature-config-service.ts:143-185`). That function refuses non-drafts, marks the current active version `ROLLED_BACK`, marks the target `ACTIVE`, repoints `activeVersionId`, clears the 30-second in-process cache entry for the key (`src/lib/cache/config-cache.ts:21`, `60-62`), and records a `VERSION_PUBLISHED` audit entry. Domain errors carry a string prefix such as `NOT_FOUND:` or `INVALID_STATE:`, which `mapDomainError()` turns into a status code (`src/lib/http/api-response.ts:30-56`).

## Verification status

The original author reported running `npx tsc --noEmit` and `npm run lint`. That could not be re-run here without installing dependencies. The tests in `tests/feature-platform.test.ts` use `node:test`, but `package.json` has no `test` script, and the imports rely on the `@/` alias and `server-only`. They cannot run as committed (details in `docs/learning/testing-rationale.md`). The rule engine *can* run without an install:

```bash
node --experimental-strip-types --no-warnings --input-type=module -e "
import { evaluateFeatureRules as ev } from './src/lib/runtime/evaluator.ts';
const doc = { defaultVariant: 'control', rules: [{ id: 'r', name: 'r', description: '', priority: 1, rolloutPercentage: 20, variant: 'beta', conditions: [] }] };
const ctx = (k) => ({ subjectKey: k, user: { role: 'x', location: 'US', plan: 'free', usageCount: 0 }, request: { country: 'US', platform: 'web' } });
let changed = 0;
for (let i = 0; i < 1000; i++) {
  const a = ev({ config: { key: 'checkout-upsell' }, version: { id: 'ver-checkout-3', document: doc }, context: ctx('u' + i) }).variant;
  const b = ev({ config: { key: 'checkout-upsell' }, version: { id: 'ver-100', document: doc }, context: ctx('u' + i) }).variant;
  if (a !== b) changed++;
}
console.log(changed);
"
```

- Goal: explain why *identical* rules give some users a different variant after a publish. **Check:** it prints `268`. The bucket hashes `subjectKey:featureKey:versionId` (`evaluator.ts:47-56`), so a new version id reshuffles a 20% rollout. (Production validation would reject `conditions: []`, which needs at least one condition, but the engine itself accepts it.)

## Verified review findings

1. **Anonymous requests are admins.** See above. Every permission check is only as strong as an unauthenticated header.
2. **Invalid input returns 500.** An uncaught `ZodError` or JSON `SyntaxError` falls through to `failure(500, error.message)` (`api-response.ts:55`).
3. **`audit:read` is never enforced.** The config detail route hands `auditTrail` to any `configs:read` role, and the list route returns every actor's email (`docs/architecture/auth-and-permissions.md`).
4. **Rollout membership is per-version** (the Check above), and rolling back to the version that is already active is allowed (`feature-config-service.ts:191-193`).
5. **`ARCHIVED` is never used**, and "replaced by a normal publish" is labeled `ROLLED_BACK` (`docs/architecture/domain-model.md`).

## Debugging scenarios

- *A user says the feature "turned off by itself" right after a deploy.* Compare `versionId` before and after in the evaluation trace. A changed `rolloutBucket` with unchanged rules is finding 4.
- *The admin UI shows a red error with a long JSON message.* That is finding 2: a validation problem surfacing as a 500. Read the Zod issue list in the message.
- *A publish succeeded but evaluations still return the old variant.* The cache is per process (`config-cache.ts:23-33`), so with more than one server process only the one that handled the publish is invalidated. The others serve the old version for up to 30 seconds.
