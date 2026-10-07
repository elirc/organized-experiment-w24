# Domain Model

```mermaid
erDiagram
    Actor ||--o{ FeatureConfigVersion : creates
    Actor ||--o{ FeatureConfigVersion : publishes
    Actor ||--o{ AuditEntry : writes
    FeatureConfig ||--o{ FeatureConfigVersion : versions
    FeatureConfig ||--o{ AuditEntry : auditTrail
    FeatureConfigVersion }o--|| FeatureConfigVersion : rollbackFrom
```

Entities:

- `Actor`
  Schema/model: `src/types/domain.ts` (`Actor`) and `prisma/schema.prisma` (`model Actor`)
  Primary service: `src/lib/auth/session.ts` resolves actors for requests and `src/lib/auth/permissions.ts` maps role to permissions.
- `FeatureConfig`
  Schema/model: `src/types/domain.ts` (`FeatureConfig`) and `prisma/schema.prisma` (`model FeatureConfig`)
  Primary service: `src/services/feature-config-service.ts` owns `listConfigs()`, `getConfigDetail()`, and `createConfig()`.
- `FeatureConfigVersion`
  Schema/model: `src/types/domain.ts` (`FeatureConfigVersion`) and `prisma/schema.prisma` (`model FeatureConfigVersion`)
  Primary service: `src/services/feature-config-service.ts` owns `createVersion()`, `publishVersion()`, and `rollbackVersion()`.
- `FeatureRuleDocument`
  Schema/model: `src/types/domain.ts` (`FeatureRuleDocument`, `FeatureRule`, `RuleCondition`)
  Primary service: `src/services/evaluation-service.ts` validates and evaluates these documents through `evaluate()` and `debugEvaluate()`.
- `AuditEntry`
  Schema/model: `src/types/domain.ts` (`AuditEntry`) and `prisma/schema.prisma` (`model AuditEntry`)
  Primary service: `src/services/audit-service.ts` owns `record()` and `listByFeatureConfigId()`.
- `EvaluationResult`
  Schema/model: `src/types/domain.ts` (`EvaluationResult`, `RuleTrace`, `ConditionTrace`)
  Primary service: `src/services/evaluation-service.ts` returns this shape after calling `evaluateFeatureRules()` in `src/lib/runtime/evaluator.ts`.

Notes:

- The current runtime uses `src/lib/data/mock-db.ts` instead of Prisma queries so the project stays runnable as a learning artifact.
- The real persistence shape still exists in `prisma/schema.prisma`, which keeps the domain model reviewable even without a live database.

## Version lifecycle (as the code actually implements it)

`FeatureConfigStatus` declares four states (`src/types/domain.ts:44`), but only three are ever assigned:

| Transition | Where | What happens |
| --- | --- | --- |
| create, then `DRAFT` | `createVersion()` (`src/services/feature-config-service.ts:110-141`) | new id `ver-<n>`, `versionNumber = max + 1` (`114`) |
| `DRAFT` to `ACTIVE` | `publishVersion()` (`143-185`) | refused unless the target is `DRAFT` (`147-149`) |
| previous `ACTIVE` to `ROLLED_BACK` | `publishVersion()` (`151-158`) and `rollbackVersion()` (`197-204`) | applies to *any* superseded version, not only real rollbacks |
| any non-draft, then a new `ACTIVE` clone | `rollbackVersion()` (`187-238`) | copies the target's `document`, sets `rollbackFromVersionId`, gets a new `versionNumber` |
| `ARCHIVED` | nowhere | declared in `domain.ts` and `prisma/schema.prisma:26-31`, never set by any code |

Things the table makes visible:
- A version that was simply replaced by a normal publish is labeled `ROLLED_BACK`. The seed shows this with `ver-checkout-1` (`src/lib/data/mock-db.ts:63`). A reader of the history cannot tell "superseded" from "pulled during an incident" without the audit trail.
- `rollbackVersion()` rejects only `DRAFT` targets (`191-193`). Rolling back to the version that is *already* active is allowed. It produces a new identical `ACTIVE` clone, marks the old one `ROLLED_BACK`, and changes the rollout bucketing (see below).
- Published versions are never edited in place. Rollback copies them (`structuredClone`, `212`), which is what keeps history trustworthy.

## Invariants and who enforces them

| Invariant | Enforced by | Gap |
| --- | --- | --- |
| at most one `ACTIVE` version per config | service code only (publish and rollback demote the current one first) | no database constraint, not even in `prisma/schema.prisma` |
| `FeatureConfig.activeVersionId` points at the `ACTIVE` version | `updateConfig()` calls in publish (`168-172`) and rollback (`221-225`) | two separate writes with no transaction. The `// ⚠️ SENIOR NOTE` at `167` exists because it is easy to forget |
| config `key` is unique | `createConfig()` throws `CONFLICT` (`80-84`) and Prisma has `@unique` (`schema.prisma:53`) | checked, then written. That is fine in one process, but a race with a real database |
| `(featureConfigId, versionNumber)` is unique | Prisma `@@unique` (`schema.prisma:80`) | the mock repository has no equivalent; the code relies on `max + 1` |
| actor `email` is unique | Prisma `@unique` (`schema.prisma:44`) | not checked in the mock, but actors are only seeded |
| ids are unique | module-level counters `configCounter`/`versionCounter` start at 100 (`feature-config-service.ts:28-29`) | the counters live in module scope while the data lives on `globalThis` (`mock-db.ts:215-220`). A dev-server reload of the service module restarts ids at `cfg-100` while earlier records survive |

`rollbackFromVersionId` is a plain string in Prisma (`schema.prisma:73`), with no relation. The `rollbackFrom` edge in the diagram above is a convention, not a foreign key.

## Rule document semantics

A `FeatureRuleDocument` is evaluated by `evaluateFeatureRules()` (`src/lib/runtime/evaluator.ts:58-112`):
1. Rules are sorted by `priority`, highest first (`66-68`). Ties keep document order.
2. Every rule is traced, even after a match. That is why the debug view can explain the rules that lost.
3. A rule wins when **all** its conditions match (`86`) **and** `bucket < rolloutPercentage` (`87`). The first such rule decides the variant; otherwise `defaultVariant` applies (`101-106`).
4. The bucket is `hash(subjectKey:featureKey:versionId) % 100` (`47-56`). Including `versionId` means a new version can reshuffle rollout membership.

Validation (`src/lib/validation/feature-config-schemas.ts`) requires at least one rule (`68`) and at least one condition per rule (`63`). It also allows array values only for `in` (`38-54`). It does **not** check that rule ids are unique within a document, or that an operator suits its field.

## Practice ladder (no install needed)

Node 22 can run the evaluator directly, because it has only `import type` imports. Run this from the repo root:

```bash
node --experimental-strip-types --no-warnings --input-type=module -e "
import { evaluateFeatureRules as ev } from './src/lib/runtime/evaluator.ts';
const doc = { defaultVariant: 'control', rules: [
  { id: 'a', name: 'a', description: '', priority: 1,  rolloutPercentage: 100, variant: 'beta',
    conditions: [{ id: 'c1', field: 'user.plan', operator: 'equals', value: 'premium' }] },
  { id: 'b', name: 'b', description: '', priority: 10, rolloutPercentage: 0,   variant: 'enabled',
    conditions: [{ id: 'c2', field: 'user.plan', operator: 'equals', value: 'premium' }] } ] };
const ctx = { subjectKey: 'u1', user: { role: 'x', location: 'US', plan: 'premium', usageCount: 0 }, request: { country: 'US', platform: 'web' } };
const r = ev({ config: { key: 'k' }, version: { id: 'v1', document: doc }, context: ctx });
console.log(r.variant, r.trace.map(t => t.ruleId).join(','));
"
```

1. Goal: predict which rule is traced first, and which variant wins. **Check:** it prints `beta b,a`. Rule `b` is traced first (priority 10), but its rollout is 0%, so rule `a` wins.
2. Goal: change rule `a`'s condition to `operator: 'gte', value: 5` and predict the result. **Check:** it prints `control b,a`, because `Number('premium')` is `NaN`.
3. Goal: keep the rules, run the same subject with `version.id: 'v2'`, and explain why a 100% or 0% rule can never flip but a 20% rule can.
