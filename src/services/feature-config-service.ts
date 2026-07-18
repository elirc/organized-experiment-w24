/**
 * What this file does:
 * Owns the application business logic for creating configs, versioning them, publishing changes, and rolling back safely.
 * What calls it:
 * API routes call these functions after auth and validation.
 * What it calls:
 * It coordinates repositories, audit logging, validation, and cache invalidation.
 * One thing a junior engineer would likely get wrong when writing something similar:
 * Update the active version pointer directly in a route handler and forget to update statuses, audit logs, and cache invalidation together.
 */

import { invalidateFeatureCache } from "@/lib/cache/config-cache";
import {
  createFeatureConfigSchema,
  createVersionSchema,
} from "@/lib/validation/feature-config-schemas";
import { featureConfigRepository } from "@/repositories/feature-config-repository";
import { userRepository } from "@/repositories/user-repository";
import { auditService } from "@/services/audit-service";
import type {
  Actor,
  FeatureConfig,
  FeatureConfigDetail,
  FeatureConfigListItem,
  FeatureConfigVersion,
} from "@/types/domain";

let configCounter = 100;
let versionCounter = 100;

function buildListItem(config: FeatureConfig): FeatureConfigListItem {
  const versions = featureConfigRepository.listVersionsForConfig(config.id);
  const activeVersion = versions.find((version) => version.id === config.activeVersionId) ?? null;

  return {
    ...config,
    activeVersionNumber: activeVersion?.versionNumber ?? null,
    draftVersionCount: versions.filter((version) => version.status === "DRAFT").length,
    activeRuleCount: activeVersion?.document.rules.length ?? 0,
  };
}

function ensureConfigExists(featureConfigId: string): FeatureConfig {
  const config = featureConfigRepository.getById(featureConfigId);

  if (!config) {
    throw new Error(`NOT_FOUND:${featureConfigId}`);
  }

  return config;
}

function ensureVersionExists(featureConfigId: string, versionId: string): FeatureConfigVersion {
  const version = featureConfigRepository.getVersionById(versionId);

  if (!version || version.featureConfigId !== featureConfigId) {
    throw new Error(`NOT_FOUND:${versionId}`);
  }

  return version;
}

export const featureConfigService = {
  listConfigs(): FeatureConfigListItem[] {
    return featureConfigRepository.listConfigs().map(buildListItem);
  },

  getConfigDetail(featureConfigId: string): FeatureConfigDetail {
    const config = ensureConfigExists(featureConfigId);

    return {
      config,
      versions: featureConfigRepository.listVersionsForConfig(featureConfigId),
      auditTrail: auditService.listByFeatureConfigId(featureConfigId),
    };
  },

  createConfig(actor: Actor, rawInput: unknown): FeatureConfig {
    const input = createFeatureConfigSchema.parse(rawInput);
    const existing = featureConfigRepository.getByKey(input.key);

    if (existing) {
      throw new Error(`CONFLICT:${input.key}`);
    }

    const config: FeatureConfig = {
      id: `cfg-${configCounter++}`,
      key: input.key,
      name: input.name,
      description: input.description,
      ownerTeam: input.ownerTeam,
      activeVersionId: null,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    const created = featureConfigRepository.createConfig(config);
    auditService.record({
      action: "CONFIG_CREATED",
      actor,
      featureConfigId: created.id,
      versionId: null,
      summary: `Created config ${created.key}.`,
      metadata: { ownerTeam: created.ownerTeam },
    });

    return created;
  },

  createVersion(actor: Actor, featureConfigId: string, rawInput: unknown): FeatureConfigVersion {
    const config = ensureConfigExists(featureConfigId);
    const input = createVersionSchema.parse(rawInput);
    const versions = featureConfigRepository.listVersionsForConfig(featureConfigId);
    const nextVersionNumber = Math.max(0, ...versions.map((version) => version.versionNumber)) + 1;

    const version: FeatureConfigVersion = {
      id: `ver-${versionCounter++}`,
      featureConfigId,
      versionNumber: nextVersionNumber,
      status: "DRAFT",
      changeSummary: input.changeSummary,
      document: input.document,
      createdById: actor.id,
      publishedById: null,
      rollbackFromVersionId: null,
      createdAt: new Date().toISOString(),
      publishedAt: null,
    };

    const created = featureConfigRepository.createVersion(version);
    auditService.record({
      action: "VERSION_CREATED",
      actor,
      featureConfigId,
      versionId: created.id,
      summary: `Created draft version v${created.versionNumber} for ${config.key}.`,
      metadata: { ruleCount: created.document.rules.length },
    });

    return created;
  },

  publishVersion(actor: Actor, featureConfigId: string, versionId: string): FeatureConfigVersion {
    const config = ensureConfigExists(featureConfigId);
    const targetVersion = ensureVersionExists(featureConfigId, versionId);

    if (targetVersion.status !== "DRAFT") {
      throw new Error("INVALID_STATE:Only draft versions can be published.");
    }

    const currentlyActive = featureConfigRepository.getActiveVersionForConfig(featureConfigId);

    if (currentlyActive) {
      featureConfigRepository.updateVersion({
        ...currentlyActive,
        status: "ROLLED_BACK",
      });
    }

    const publishedVersion = featureConfigRepository.updateVersion({
      ...targetVersion,
      status: "ACTIVE",
      publishedById: actor.id,
      publishedAt: new Date().toISOString(),
    });

    // ⚠️ SENIOR NOTE: Publishing is a multi-record transition; forgetting this pointer update would make reads and evaluations disagree.
    featureConfigRepository.updateConfig({
      ...config,
      activeVersionId: publishedVersion.id,
      updatedAt: new Date().toISOString(),
    });

    invalidateFeatureCache(config.key);
    auditService.record({
      action: "VERSION_PUBLISHED",
      actor,
      featureConfigId,
      versionId: publishedVersion.id,
      summary: `Published v${publishedVersion.versionNumber} for ${config.key}.`,
      metadata: { previousActiveVersionId: currentlyActive?.id ?? null },
    });

    return publishedVersion;
  },

  rollbackVersion(actor: Actor, featureConfigId: string, targetVersionId: string): FeatureConfigVersion {
    const config = ensureConfigExists(featureConfigId);
    const targetVersion = ensureVersionExists(featureConfigId, targetVersionId);

    if (targetVersion.status === "DRAFT") {
      throw new Error("INVALID_STATE:Draft versions cannot be rollback targets.");
    }

    const versions = featureConfigRepository.listVersionsForConfig(featureConfigId);
    const nextVersionNumber = Math.max(0, ...versions.map((version) => version.versionNumber)) + 1;
    const activeVersion = featureConfigRepository.getActiveVersionForConfig(featureConfigId);

    if (activeVersion) {
      featureConfigRepository.updateVersion({
        ...activeVersion,
        status: "ROLLED_BACK",
      });
    }

    const rollbackVersion: FeatureConfigVersion = {
      id: `ver-${versionCounter++}`,
      featureConfigId,
      versionNumber: nextVersionNumber,
      status: "ACTIVE",
      changeSummary: `Rollback clone of v${targetVersion.versionNumber}: ${targetVersion.changeSummary}`,
      document: structuredClone(targetVersion.document),
      createdById: actor.id,
      publishedById: actor.id,
      rollbackFromVersionId: targetVersion.id,
      createdAt: new Date().toISOString(),
      publishedAt: new Date().toISOString(),
    };

    const created = featureConfigRepository.createVersion(rollbackVersion);
    featureConfigRepository.updateConfig({
      ...config,
      activeVersionId: created.id,
      updatedAt: new Date().toISOString(),
    });

    invalidateFeatureCache(config.key);
    auditService.record({
      action: "VERSION_ROLLED_BACK",
      actor,
      featureConfigId,
      versionId: created.id,
      summary: `Rolled ${config.key} back to a clone of v${targetVersion.versionNumber}.`,
      metadata: { rollbackSourceVersionId: targetVersion.id },
    });

    return created;
  },

  listActors() {
    return userRepository.list();
  },
};
