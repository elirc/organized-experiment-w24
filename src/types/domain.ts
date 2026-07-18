/**
 * What this file does:
 * Defines the domain types shared across validation, repositories, services, routes, and UI.
 * What calls it:
 * Most feature platform files import these types to keep boundaries consistent.
 * What it calls:
 * This file is type-only and does not call other modules.
 * One thing a junior engineer would likely get wrong when writing something similar:
 * Let route payload shapes drift away from service and repository shapes until the app has three conflicting "truths."
 */

export type PlatformRole =
  | "PLATFORM_ADMIN"
  | "RELEASE_MANAGER"
  | "ANALYST"
  | "SUPPORT_VIEWER";

export type Permission =
  | "configs:read"
  | "configs:write"
  | "versions:create"
  | "versions:publish"
  | "versions:rollback"
  | "evaluations:debug"
  | "audit:read";

export type VariantValue = "enabled" | "disabled" | "beta" | "control";

export type ConditionField =
  | "user.role"
  | "user.location"
  | "user.plan"
  | "user.usageCount"
  | "request.country"
  | "request.platform";

export type ConditionOperator =
  | "equals"
  | "not_equals"
  | "in"
  | "gte"
  | "lte";

export type FeatureConfigStatus = "DRAFT" | "ACTIVE" | "ROLLED_BACK" | "ARCHIVED";

export type AuditAction =
  | "CONFIG_CREATED"
  | "VERSION_CREATED"
  | "VERSION_PUBLISHED"
  | "VERSION_ROLLED_BACK"
  | "EVALUATION_DEBUGGED";

export interface Actor {
  id: string;
  name: string;
  email: string;
  role: PlatformRole;
}

export interface RuleCondition {
  id: string;
  field: ConditionField;
  operator: ConditionOperator;
  value: string | number | string[];
}

export interface FeatureRule {
  id: string;
  name: string;
  description: string;
  priority: number;
  rolloutPercentage: number;
  variant: VariantValue;
  conditions: RuleCondition[];
}

export interface FeatureRuleDocument {
  defaultVariant: VariantValue;
  rules: FeatureRule[];
}

export interface FeatureConfig {
  id: string;
  key: string;
  name: string;
  description: string;
  ownerTeam: string;
  activeVersionId: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface FeatureConfigVersion {
  id: string;
  featureConfigId: string;
  versionNumber: number;
  status: FeatureConfigStatus;
  changeSummary: string;
  document: FeatureRuleDocument;
  createdById: string;
  publishedById: string | null;
  rollbackFromVersionId: string | null;
  createdAt: string;
  publishedAt: string | null;
}

export interface AuditEntry {
  id: string;
  action: AuditAction;
  actorId: string;
  featureConfigId: string;
  versionId: string | null;
  summary: string;
  metadata: Record<string, unknown>;
  createdAt: string;
}

export interface EvaluationContext {
  subjectKey: string;
  user: {
    role: string;
    location: string;
    plan: string;
    usageCount: number;
  };
  request: {
    country: string;
    platform: string;
  };
}

export interface ConditionTrace {
  conditionId: string;
  field: ConditionField;
  operator: ConditionOperator;
  expectedValue: string | number | string[];
  actualValue: string | number | string[] | undefined;
  matched: boolean;
}

export interface RuleTrace {
  ruleId: string;
  ruleName: string;
  matchedConditions: boolean;
  rolloutPercentage: number;
  rolloutBucket: number;
  rolloutMatched: boolean;
  variant: VariantValue;
  conditions: ConditionTrace[];
}

export interface EvaluationResult {
  configKey: string;
  versionId: string;
  variant: VariantValue;
  matchedRuleId: string | null;
  matchedRuleName: string | null;
  trace: RuleTrace[];
  defaultVariant: VariantValue;
}

export interface FeatureConfigListItem extends FeatureConfig {
  activeVersionNumber: number | null;
  draftVersionCount: number;
  activeRuleCount: number;
}

export interface FeatureConfigDetail {
  config: FeatureConfig;
  versions: FeatureConfigVersion[];
  auditTrail: AuditEntry[];
}

export interface MockDatabaseState {
  actors: Actor[];
  featureConfigs: FeatureConfig[];
  featureConfigVersions: FeatureConfigVersion[];
  auditEntries: AuditEntry[];
}
