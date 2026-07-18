import assert from "node:assert/strict";
import test, { beforeEach } from "node:test";
import { POST as publishVersionRoute } from "../src/app/api/feature-configs/[featureConfigId]/versions/[versionId]/publish/route";
import { resetMockDb } from "../src/lib/data/mock-db";
import { createVersionSchema } from "../src/lib/validation/feature-config-schemas";
import { featureConfigRepository } from "../src/repositories/feature-config-repository";
import { userRepository } from "../src/repositories/user-repository";
import { featureConfigService } from "../src/services/feature-config-service";

beforeEach(() => {
  resetMockDb();
});

test("support viewer cannot publish a draft version", async () => {
  // This is worth a test because UI-only permission checks are never enough.
  // It catches the production bug where a read-only user can still hit the endpoint directly and change live behavior.
  const request = new Request(
    "http://localhost/api/feature-configs/cfg-checkout-upsell/versions/ver-checkout-3/publish",
    {
      method: "POST",
      headers: {
        "x-demo-actor-id": "actor-support",
      },
    },
  );

  const response = await publishVersionRoute(request, {
    params: Promise.resolve({
      featureConfigId: "cfg-checkout-upsell",
      versionId: "ver-checkout-3",
    }),
  });

  assert.equal(response.status, 403);
});

test("version schema rejects array values for non-in conditions", () => {
  // This is worth a test because rule documents become dangerous when operator/value semantics drift.
  // It catches the production bug where malformed JSON passes validation and later fails deep inside the evaluator.
  const parsed = createVersionSchema.safeParse({
    changeSummary: "Bad rule shape that should never be accepted.",
    document: {
      defaultVariant: "disabled",
      rules: [
        {
          id: "rule-bad",
          name: "Broken rule",
          description: "This rule should fail because equals cannot take an array.",
          priority: 100,
          rolloutPercentage: 10,
          variant: "enabled",
          conditions: [
            {
              id: "cond-bad",
              field: "request.country",
              operator: "equals",
              value: ["US", "CA"],
            },
          ],
        },
      ],
    },
  });

  assert.equal(parsed.success, false);
});

test("rollback rejects draft versions as rollback targets", () => {
  // This is worth a test because rollback is a state transition with real operational risk.
  // It catches the production bug where an unfinished draft could accidentally become live during an incident.
  const actor = userRepository.getById("actor-admin");

  assert.ok(actor);
  assert.throws(
    () => featureConfigService.rollbackVersion(actor, "cfg-checkout-upsell", "ver-checkout-3"),
    /Draft versions cannot be rollback targets/,
  );
});

test("repository scopes version lists to the requested config", () => {
  // This is worth a test because scoping mistakes are one of the easiest ways to leak unrelated data.
  // It catches the production bug where a detail view mixes versions across configs because one filter went missing.
  const versions = featureConfigRepository.listVersionsForConfig("cfg-smart-search");

  assert.ok(versions.length > 0);
  assert.ok(versions.every((version) => version.featureConfigId === "cfg-smart-search"));
  assert.ok(versions.every((version) => !version.id.startsWith("ver-checkout")));
});
