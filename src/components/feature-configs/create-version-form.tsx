"use client";

/**
 * What this file does:
 * Captures a new version document and posts it through the API boundary.
 * What calls it:
 * The detail view renders this form.
 * What it calls:
 * It uses the actor-aware API client and invalidates related React Query caches.
 * One thing a junior engineer would likely get wrong when writing something similar:
 * Trust free-form JSON without giving the backend the final say through the Zod boundary.
 */

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { apiFetch } from "@/hooks/api-client";
import { useActorId } from "@/hooks/use-actor-id";
import type { FeatureConfigVersion } from "@/types/domain";

const starterDocument = JSON.stringify(
  {
    defaultVariant: "disabled",
    rules: [
      {
        id: "rule-new-1",
        name: "Premium US rollout",
        description: "Start with premium users in the US before widening exposure.",
        priority: 200,
        rolloutPercentage: 10,
        variant: "enabled",
        conditions: [
          { id: "cond-new-1", field: "user.plan", operator: "equals", value: "premium" },
          { id: "cond-new-2", field: "request.country", operator: "equals", value: "US" },
        ],
      },
    ],
  },
  null,
  2,
);

export function CreateVersionForm({ featureConfigId }: { featureConfigId: string }) {
  const actorId = useActorId();
  const queryClient = useQueryClient();
  const [changeSummary, setChangeSummary] = useState("Draft update for the next rollout stage.");
  const [documentText, setDocumentText] = useState(starterDocument);

  const mutation = useMutation({
    mutationFn: async () => {
      const document = JSON.parse(documentText) as unknown;

      return apiFetch<FeatureConfigVersion>(
        `/api/feature-configs/${featureConfigId}/versions`,
        {
          method: "POST",
          actorId,
          body: JSON.stringify({ changeSummary, document }),
        },
      );
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["feature-config-detail", actorId, featureConfigId] });
      await queryClient.invalidateQueries({ queryKey: ["feature-configs"] });
    },
  });

  return (
    <section className="rounded-[1.75rem] border border-slate-200 bg-white p-6 shadow-sm">
      <div className="mb-5">
        <p className="text-sm font-semibold uppercase tracking-[0.24em] text-teal-700">New version</p>
        <h2 className="mt-2 text-xl font-semibold tracking-tight text-slate-950">Create a draft from structured JSON rules</h2>
      </div>

      <div className="grid gap-4">
        <input
          className="rounded-2xl border border-slate-300 px-4 py-3 outline-none"
          value={changeSummary}
          onChange={(event) => setChangeSummary(event.target.value)}
        />
        <textarea
          className="min-h-80 rounded-2xl border border-slate-300 px-4 py-3 font-mono text-sm outline-none"
          value={documentText}
          onChange={(event) => setDocumentText(event.target.value)}
        />
        <button
          className="rounded-full bg-slate-950 px-5 py-3 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:bg-slate-400"
          disabled={mutation.isPending}
          onClick={() => mutation.mutate()}
          type="button"
        >
          {mutation.isPending ? "Saving draft..." : "Create draft version"}
        </button>
        {mutation.error ? <p className="text-sm text-rose-700">{mutation.error.message}</p> : null}
      </div>
    </section>
  );
}
