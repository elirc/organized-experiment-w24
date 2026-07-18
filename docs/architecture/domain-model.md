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
