"use client";

/**
 * What this file does:
 * Runs a debug evaluation against the active version and renders the "why this rule applied" trace.
 * What calls it:
 * The detail view renders this simulator.
 * What it calls:
 * It posts to the evaluation API and displays the returned trace.
 * One thing a junior engineer would likely get wrong when writing something similar:
 * Show only the winning variant and throw away the failed-rule trace that makes incidents debuggable.
 */

import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { apiFetch } from "@/hooks/api-client";
import { useActorId } from "@/hooks/use-actor-id";
import type { EvaluationResult } from "@/types/domain";

const starterPayload = JSON.stringify(
  {
    subjectKey: "user-123",
    user: {
      role: "ANALYST",
      location: "US",
      plan: "premium",
      usageCount: 24,
    },
    request: {
      country: "US",
      platform: "web",
    },
  },
  null,
  2,
);

export function EvaluationSimulator({ featureConfigId }: { featureConfigId: string }) {
  const actorId = useActorId();
  const [payloadText, setPayloadText] = useState(starterPayload);

  const mutation = useMutation({
    mutationFn: async () => {
      const payload = JSON.parse(payloadText) as unknown;
      return apiFetch<EvaluationResult>(`/api/feature-configs/${featureConfigId}/evaluate`, {
        method: "POST",
        actorId,
        body: JSON.stringify(payload),
      });
    },
  });

  return (
    <section className="rounded-[1.75rem] border border-slate-200 bg-white p-6 shadow-sm">
      <div className="mb-5">
        <p className="text-sm font-semibold uppercase tracking-[0.24em] text-teal-700">Explain evaluation</p>
        <h2 className="mt-2 text-xl font-semibold tracking-tight text-slate-950">Debug why a rule matched</h2>
      </div>

      <div className="grid gap-4">
        <textarea
          className="min-h-72 rounded-2xl border border-slate-300 px-4 py-3 font-mono text-sm outline-none"
          value={payloadText}
          onChange={(event) => setPayloadText(event.target.value)}
        />
        <button
          className="rounded-full bg-teal-700 px-5 py-3 text-sm font-semibold text-white transition hover:bg-teal-800 disabled:bg-teal-400"
          disabled={mutation.isPending}
          onClick={() => mutation.mutate()}
          type="button"
        >
          {mutation.isPending ? "Evaluating..." : "Run evaluation"}
        </button>

        {mutation.error ? <p className="text-sm text-rose-700">{mutation.error.message}</p> : null}

        {mutation.data ? (
          <div className="rounded-[1.5rem] border border-teal-200 bg-teal-50 p-5">
            <div className="grid gap-3 sm:grid-cols-4">
              <div>
                <p className="text-xs uppercase tracking-[0.16em] text-teal-700">Result</p>
                <p className="mt-2 text-xl font-semibold text-slate-950">{mutation.data.variant}</p>
              </div>
              <div>
                <p className="text-xs uppercase tracking-[0.16em] text-teal-700">Matched rule</p>
                <p className="mt-2 text-sm font-semibold text-slate-950">
                  {mutation.data.matchedRuleName ?? "Default fallback"}
                </p>
              </div>
              <div>
                <p className="text-xs uppercase tracking-[0.16em] text-teal-700">Version</p>
                <p className="mt-2 text-sm font-semibold text-slate-950">{mutation.data.versionId}</p>
              </div>
              <div>
                <p className="text-xs uppercase tracking-[0.16em] text-teal-700">Default</p>
                <p className="mt-2 text-sm font-semibold text-slate-950">{mutation.data.defaultVariant}</p>
              </div>
            </div>

            <div className="mt-5 grid gap-4">
              {mutation.data.trace.map((rule) => (
                <article className="rounded-[1.25rem] border border-white bg-white p-4" key={rule.ruleId}>
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h3 className="text-base font-semibold text-slate-950">{rule.ruleName}</h3>
                      <p className="mt-1 text-sm text-slate-600">
                        Conditions: {rule.matchedConditions ? "matched" : "failed"} | Rollout: bucket {rule.rolloutBucket} / {rule.rolloutPercentage}
                      </p>
                    </div>
                    <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700">
                      Variant {rule.variant}
                    </span>
                  </div>

                  <div className="mt-4 grid gap-2">
                    {rule.conditions.map((condition) => (
                      <div className="rounded-2xl bg-slate-50 px-4 py-3 text-sm text-slate-700" key={condition.conditionId}>
                        <span className="font-medium text-slate-950">{condition.field}</span> {condition.operator}{" "}
                        <span className="font-mono">{JSON.stringify(condition.expectedValue)}</span> | actual{" "}
                        <span className="font-mono">{JSON.stringify(condition.actualValue)}</span> |{" "}
                        <span className={condition.matched ? "text-teal-700" : "text-rose-700"}>
                          {condition.matched ? "matched" : "failed"}
                        </span>
                      </div>
                    ))}
                  </div>
                </article>
              ))}
            </div>
          </div>
        ) : null}
      </div>
    </section>
  );
}
