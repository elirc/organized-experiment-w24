/**
 * What this file does:
 * Encapsulates all reads and writes for feature configs and their versions.
 * What calls it:
 * Feature config and evaluation services call into this repository.
 * What it calls:
 * It mutates the mock database singleton and returns cloned records to avoid shared-state surprises.
 * One thing a junior engineer would likely get wrong when writing something similar:
 * Sneak business rules like "only one active version" into random route handlers instead of keeping those transitions visible in the service layer.
 */

import { getMockDb } from "@/lib/data/mock-db";
import type { FeatureConfig, FeatureConfigVersion } from "@/types/domain";

function clone<T>(value: T): T {
  return structuredClone(value);
}

export const featureConfigRepository = {
  listConfigs(): FeatureConfig[] {
    return getMockDb().featureConfigs.map(clone);
  },

  getById(featureConfigId: string): FeatureConfig | null {
    const config = getMockDb().featureConfigs.find((candidate) => candidate.id === featureConfigId);
    return config ? clone(config) : null;
  },

  getByKey(featureKey: string): FeatureConfig | null {
    const config = getMockDb().featureConfigs.find((candidate) => candidate.key === featureKey);
    return config ? clone(config) : null;
  },

  createConfig(config: FeatureConfig): FeatureConfig {
    getMockDb().featureConfigs.unshift(clone(config));
    return clone(config);
  },

  updateConfig(config: FeatureConfig): FeatureConfig {
    const database = getMockDb();
    const index = database.featureConfigs.findIndex((candidate) => candidate.id === config.id);

    if (index === -1) {
      throw new Error(`NOT_FOUND:${config.id}`);
    }

    database.featureConfigs[index] = clone(config);
    return clone(config);
  },

  listVersionsForConfig(featureConfigId: string): FeatureConfigVersion[] {
    // ⚠️ SENIOR NOTE: Missing this filter would leak one config's rollout plan into another config's detail view.
    return getMockDb()
      .featureConfigVersions.filter((version) => version.featureConfigId === featureConfigId)
      .sort((left, right) => right.versionNumber - left.versionNumber)
      .map(clone);
  },

  getVersionById(versionId: string): FeatureConfigVersion | null {
    const version = getMockDb().featureConfigVersions.find((candidate) => candidate.id === versionId);
    return version ? clone(version) : null;
  },

  getActiveVersionForConfig(featureConfigId: string): FeatureConfigVersion | null {
    const config = getMockDb().featureConfigs.find((candidate) => candidate.id === featureConfigId);

    if (!config?.activeVersionId) {
      return null;
    }

    const activeVersion = getMockDb().featureConfigVersions.find(
      (version) =>
        version.id === config.activeVersionId && version.featureConfigId === featureConfigId,
    );

    return activeVersion ? clone(activeVersion) : null;
  },

  createVersion(version: FeatureConfigVersion): FeatureConfigVersion {
    getMockDb().featureConfigVersions.unshift(clone(version));
    return clone(version);
  },

  updateVersion(version: FeatureConfigVersion): FeatureConfigVersion {
    const database = getMockDb();
    const index = database.featureConfigVersions.findIndex(
      (candidate) => candidate.id === version.id,
    );

    if (index === -1) {
      throw new Error(`NOT_FOUND:${version.id}`);
    }

    database.featureConfigVersions[index] = clone(version);
    return clone(version);
  },
};
