/**
 * What this file does:
 * Defines the Zod boundary for config authoring, version creation, and evaluation requests.
 * What calls it:
 * API routes and services parse incoming payloads with these schemas before business logic executes.
 * What it calls:
 * It depends on Zod and shared domain enums expressed as string literals.
 * One thing a junior engineer would likely get wrong when writing something similar:
 * Validate only that "JSON exists" instead of constraining the shape well enough to make the evaluator trustworthy.
 */

import { z } from "zod";

const variantSchema = z.enum(["enabled", "disabled", "beta", "control"]);
const conditionFieldSchema = z.enum([
  "user.role",
  "user.location",
  "user.plan",
  "user.usageCount",
  "request.country",
  "request.platform",
]);
const conditionOperatorSchema = z.enum([
  "equals",
  "not_equals",
  "in",
  "gte",
  "lte",
]);

export const ruleConditionSchema = z
  .object({
    id: z.string().min(1),
    field: conditionFieldSchema,
    operator: conditionOperatorSchema,
    value: z.union([z.string(), z.number(), z.array(z.string()).min(1)]),
  })
  .superRefine((condition, ctx) => {
    const expectsArray = condition.operator === "in";

    if (expectsArray && !Array.isArray(condition.value)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "`in` conditions require an array of string values.",
      });
    }

    if (!expectsArray && Array.isArray(condition.value)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Only `in` conditions may use an array value.",
      });
    }
  });

export const featureRuleSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(3),
  description: z.string().min(10),
  priority: z.number().int().min(0).max(1000),
  rolloutPercentage: z.number().min(0).max(100),
  variant: variantSchema,
  conditions: z.array(ruleConditionSchema).min(1),
});

export const featureRuleDocumentSchema = z.object({
  defaultVariant: variantSchema,
  rules: z.array(featureRuleSchema).min(1),
});

export const createFeatureConfigSchema = z.object({
  key: z
    .string()
    .min(3)
    .max(64)
    .regex(/^[a-z0-9_]+$/, "Config keys must use lowercase letters, numbers, and underscores."),
  name: z.string().min(3).max(80),
  description: z.string().min(10).max(240),
  ownerTeam: z.string().min(2).max(80),
});

export const createVersionSchema = z.object({
  changeSummary: z.string().min(10).max(240),
  document: featureRuleDocumentSchema,
});

export const evaluationContextSchema = z.object({
  subjectKey: z.string().min(1),
  user: z.object({
    role: z.string().min(1),
    location: z.string().min(1),
    plan: z.string().min(1),
    usageCount: z.number().int().min(0),
  }),
  request: z.object({
    country: z.string().min(2).max(2),
    platform: z.string().min(2),
  }),
});

export type CreateFeatureConfigInput = z.infer<typeof createFeatureConfigSchema>;
export type CreateVersionInput = z.infer<typeof createVersionSchema>;
export type EvaluationContextInput = z.infer<typeof evaluationContextSchema>;
