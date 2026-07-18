/**
 * What this file does:
 * Loads the active version snapshot for a feature config, evaluates it against request context, and returns the debug trace.
 * What calls it:
 * Runtime-facing API routes and the admin simulator call this service.
 * What it calls:
 * It coordinates repositories, the cache, validation, the evaluator, and audit logging.
 * One thing a junior engineer would likely get wrong when writing something similar:
 * Re-fetch and re-parse everything for every evaluation without any cache seam, then discover performance problems only after launch.
 */

import {
  readCachedActiveVersion,
  writeCachedActiveVersion,
} from "@/lib/cache/config-cache";
import { evaluateFeatureRules } from "@/lib/runtime/evaluator";
import { evaluationContextSchema } from "@/lib/validation/feature-config-schemas";
import { featureConfigRepository } from "@/repositories/feature-config-repository";
import { auditService } from "@/services/audit-service";
import type { Actor, EvaluationResult, FeatureConfigVersion } from "@/types/domain";

function loadActiveVersionForEvaluation(featureConfigId: string): {
  config: ReturnType<typeof featureConfigRepository.getById>;
  version: FeatureConfigVersion;
} {
  const config = featureConfigRepository.getById(featureConfigId);

  if (!config) {
    throw new Error(`NOT_FOUND:${featureConfigId}`);
  }

  const cachedVersion = readCachedActiveVersion(config.key);

  if (cachedVersion) {
    return { config, version: cachedVersion };
  }

  const activeVersion = featureConfigRepository.getActiveVersionForConfig(featureConfigId);

  if (!activeVersion) {
    throw new Error("INVALID_STATE:Config has no active version.");
  }

  writeCachedActiveVersion(config.key, activeVersion);
  return { config, version: activeVersion };
}

export const evaluationService = {
  evaluate(featureConfigId: string, rawContext: unknown): EvaluationResult {
    const context = evaluationContextSchema.parse(rawContext);
    const loaded = loadActiveVersionForEvaluation(featureConfigId);

    if (!loaded.config) {
      throw new Error(`NOT_FOUND:${featureConfigId}`);
    }

    return evaluateFeatureRules({
      config: loaded.config,
      version: loaded.version,
      context,
    });
  },

  debugEvaluate(actor: Actor, featureConfigId: string, rawContext: unknown): EvaluationResult {
    const result = this.evaluate(featureConfigId, rawContext);
    const config = featureConfigRepository.getById(featureConfigId);

    if (config) {
      auditService.record({
        action: "EVALUATION_DEBUGGED",
        actor,
        featureConfigId,
        versionId: result.versionId,
        summary: `Debugged evaluation for ${config.key}.`,
        metadata: {
          variant: result.variant,
          matchedRuleId: result.matchedRuleId,
          subjectKey: (rawContext as { subjectKey?: string }).subjectKey ?? "unknown",
        },
      });
    }

    return result;
  },
};
