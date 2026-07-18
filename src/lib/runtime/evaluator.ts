/**
 * What this file does:
 * Evaluates a versioned rule document against request context and returns a detailed trace explaining why a rule matched or failed.
 * What calls it:
 * The evaluation service uses it for runtime checks and the debug simulator UI.
 * What it calls:
 * It works on validated domain objects and does not touch repositories directly.
 * One thing a junior engineer would likely get wrong when writing something similar:
 * Stop at the first truthy condition and lose the trace data needed to explain why users saw a specific behavior.
 */

import type {
  ConditionTrace,
  EvaluationContext,
  EvaluationResult,
  FeatureConfig,
  FeatureConfigVersion,
  RuleCondition,
  RuleTrace,
} from "@/types/domain";

function readFieldValue(context: EvaluationContext, field: RuleCondition["field"]) {
  const [namespace, attribute] = field.split(".");
  const container = namespace === "user" ? context.user : context.request;
  return container[attribute as keyof typeof container];
}

function matchesCondition(condition: RuleCondition, actualValue: unknown): boolean {
  switch (condition.operator) {
    case "equals":
      return actualValue === condition.value;
    case "not_equals":
      return actualValue !== condition.value;
    case "in":
      return Array.isArray(condition.value)
        ? condition.value.includes(String(actualValue))
        : false;
    case "gte":
      return Number(actualValue) >= Number(condition.value);
    case "lte":
      return Number(actualValue) <= Number(condition.value);
    default:
      return false;
  }
}

function computeStableBucket(subjectKey: string, featureKey: string, versionId: string): number {
  const input = `${subjectKey}:${featureKey}:${versionId}`;
  let hash = 0;

  for (let index = 0; index < input.length; index += 1) {
    hash = (hash * 31 + input.charCodeAt(index)) % 10_000;
  }

  return hash % 100;
}

export function evaluateFeatureRules(args: {
  config: FeatureConfig;
  version: FeatureConfigVersion;
  context: EvaluationContext;
}): EvaluationResult {
  const { config, version, context } = args;
  const rolloutBucket = computeStableBucket(context.subjectKey, config.key, version.id);

  const trace: RuleTrace[] = version.document.rules
    .slice()
    .sort((left, right) => right.priority - left.priority)
    .map((rule) => {
      const conditions: ConditionTrace[] = rule.conditions.map((condition) => {
        const actualValue = readFieldValue(context, condition.field);

        return {
          conditionId: condition.id,
          field: condition.field,
          operator: condition.operator,
          expectedValue: condition.value,
          actualValue:
            typeof actualValue === "string" || typeof actualValue === "number"
              ? actualValue
              : undefined,
          matched: matchesCondition(condition, actualValue),
        };
      });

      const matchedConditions = conditions.every((item) => item.matched);
      const rolloutMatched = rolloutBucket < rule.rolloutPercentage;

      return {
        ruleId: rule.id,
        ruleName: rule.name,
        matchedConditions,
        rolloutPercentage: rule.rolloutPercentage,
        rolloutBucket,
        rolloutMatched,
        variant: rule.variant,
        conditions,
      };
    });

  const matchedRule = trace.find((item) => item.matchedConditions && item.rolloutMatched);

  return {
    configKey: config.key,
    versionId: version.id,
    variant: matchedRule?.variant ?? version.document.defaultVariant,
    matchedRuleId: matchedRule?.ruleId ?? null,
    matchedRuleName: matchedRule?.ruleName ?? null,
    trace,
    defaultVariant: version.document.defaultVariant,
  };
}
