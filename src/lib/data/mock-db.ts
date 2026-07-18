/**
 * What this file does:
 * Hosts the in-memory data store and seed records that stand in for PostgreSQL during learning-mode development.
 * What calls it:
 * Repository files read and write through this singleton so service code still feels production-shaped.
 * What it calls:
 * It only depends on shared domain types.
 * One thing a junior engineer would likely get wrong when writing something similar:
 * Put mutable arrays directly in services, which makes tests flaky and hides where the data boundary actually lives.
 */

import type {
  Actor,
  AuditEntry,
  FeatureConfig,
  FeatureConfigVersion,
  MockDatabaseState,
} from "@/types/domain";

declare global {
  var __W24_MOCK_DB__: MockDatabaseState | undefined;
}

const now = new Date("2026-04-13T12:00:00.000Z").toISOString();

const actors: Actor[] = [
  { id: "actor-admin", name: "Nina Platform", email: "nina@example.com", role: "PLATFORM_ADMIN" },
  { id: "actor-release", name: "Ravi Release", email: "ravi@example.com", role: "RELEASE_MANAGER" },
  { id: "actor-analyst", name: "Avery Analyst", email: "avery@example.com", role: "ANALYST" },
  { id: "actor-support", name: "Sky Support", email: "sky@example.com", role: "SUPPORT_VIEWER" },
];

const featureConfigs: FeatureConfig[] = [
  {
    id: "cfg-checkout-upsell",
    key: "checkout_upsell_banner",
    name: "Checkout Upsell Banner",
    description:
      "Controls which upsell banner appears at checkout based on audience targeting and staged rollout.",
    ownerTeam: "Growth Platform",
    activeVersionId: "ver-checkout-2",
    createdAt: now,
    updatedAt: now,
  },
  {
    id: "cfg-smart-search",
    key: "smart_search_ranking",
    name: "Smart Search Ranking",
    description:
      "Tunes search ranking behavior for beta cohorts without forcing a code deploy.",
    ownerTeam: "Search Experience",
    activeVersionId: "ver-search-1",
    createdAt: now,
    updatedAt: now,
  },
];

const featureConfigVersions: FeatureConfigVersion[] = [
  {
    id: "ver-checkout-1",
    featureConfigId: "cfg-checkout-upsell",
    versionNumber: 1,
    status: "ROLLED_BACK",
    changeSummary: "Initial rollout for US beta users with low exposure.",
    document: {
      defaultVariant: "disabled",
      rules: [
        {
          id: "rule-checkout-1",
          name: "Beta users in the US",
          description: "Start with existing beta users so support volume stays manageable.",
          priority: 100,
          rolloutPercentage: 10,
          variant: "beta",
          conditions: [
            { id: "cond-checkout-1a", field: "user.plan", operator: "equals", value: "beta" },
            { id: "cond-checkout-1b", field: "request.country", operator: "equals", value: "US" },
          ],
        },
      ],
    },
    createdById: "actor-admin",
    publishedById: "actor-admin",
    rollbackFromVersionId: null,
    createdAt: now,
    publishedAt: now,
  },
  {
    id: "ver-checkout-2",
    featureConfigId: "cfg-checkout-upsell",
    versionNumber: 2,
    status: "ACTIVE",
    changeSummary: "Expand rollout to premium plans with a guarded 35% ramp.",
    document: {
      defaultVariant: "disabled",
      rules: [
        {
          id: "rule-checkout-2a",
          name: "Premium members in the US",
          description: "Primary growth cohort with moderate exposure.",
          priority: 200,
          rolloutPercentage: 35,
          variant: "enabled",
          conditions: [
            { id: "cond-checkout-2a-1", field: "user.plan", operator: "equals", value: "premium" },
            { id: "cond-checkout-2a-2", field: "request.country", operator: "equals", value: "US" },
          ],
        },
        {
          id: "rule-checkout-2b",
          name: "Analyst debug cohort",
          description: "Allows analysts to preview the live experience for debugging.",
          priority: 50,
          rolloutPercentage: 100,
          variant: "beta",
          conditions: [
            { id: "cond-checkout-2b-1", field: "user.role", operator: "equals", value: "ANALYST" },
          ],
        },
      ],
    },
    createdById: "actor-release",
    publishedById: "actor-release",
    rollbackFromVersionId: null,
    createdAt: now,
    publishedAt: now,
  },
  {
    id: "ver-checkout-3",
    featureConfigId: "cfg-checkout-upsell",
    versionNumber: 3,
    status: "DRAFT",
    changeSummary: "Draft widening coverage to CA plus a higher premium ramp.",
    document: {
      defaultVariant: "disabled",
      rules: [
        {
          id: "rule-checkout-3a",
          name: "Premium North America members",
          description: "Candidate release for a wider premium audience.",
          priority: 200,
          rolloutPercentage: 60,
          variant: "enabled",
          conditions: [
            { id: "cond-checkout-3a-1", field: "user.plan", operator: "equals", value: "premium" },
            { id: "cond-checkout-3a-2", field: "request.country", operator: "in", value: ["US", "CA"] },
          ],
        },
      ],
    },
    createdById: "actor-admin",
    publishedById: null,
    rollbackFromVersionId: null,
    createdAt: now,
    publishedAt: null,
  },
  {
    id: "ver-search-1",
    featureConfigId: "cfg-smart-search",
    versionNumber: 1,
    status: "ACTIVE",
    changeSummary: "Enable beta ranking for frequent search users in supported regions.",
    document: {
      defaultVariant: "control",
      rules: [
        {
          id: "rule-search-1",
          name: "High-usage beta cohort",
          description: "Target customers whose behavior makes ranking changes easier to measure.",
          priority: 120,
          rolloutPercentage: 25,
          variant: "beta",
          conditions: [
            { id: "cond-search-1a", field: "user.usageCount", operator: "gte", value: 20 },
            { id: "cond-search-1b", field: "user.location", operator: "in", value: ["US", "DE", "GB"] },
          ],
        },
      ],
    },
    createdById: "actor-admin",
    publishedById: "actor-admin",
    rollbackFromVersionId: null,
    createdAt: now,
    publishedAt: now,
  },
];

const auditEntries: AuditEntry[] = [
  {
    id: "audit-1",
    action: "VERSION_PUBLISHED",
    actorId: "actor-release",
    featureConfigId: "cfg-checkout-upsell",
    versionId: "ver-checkout-2",
    summary: "Published checkout upsell v2 to replace v1.",
    metadata: { previousActiveVersionId: "ver-checkout-1" },
    createdAt: now,
  },
  {
    id: "audit-2",
    action: "VERSION_CREATED",
    actorId: "actor-admin",
    featureConfigId: "cfg-checkout-upsell",
    versionId: "ver-checkout-3",
    summary: "Created draft v3 for a wider North America rollout.",
    metadata: { clonedFromVersionId: "ver-checkout-2" },
    createdAt: now,
  },
];

function createSeedState(): MockDatabaseState {
  return structuredClone({ actors, featureConfigs, featureConfigVersions, auditEntries });
}

export function getMockDb(): MockDatabaseState {
  if (!globalThis.__W24_MOCK_DB__) {
    globalThis.__W24_MOCK_DB__ = createSeedState();
  }

  return globalThis.__W24_MOCK_DB__;
}

export function resetMockDb(): MockDatabaseState {
  globalThis.__W24_MOCK_DB__ = createSeedState();
  return globalThis.__W24_MOCK_DB__;
}
