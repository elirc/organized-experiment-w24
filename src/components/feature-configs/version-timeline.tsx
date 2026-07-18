"use client";

/**
 * What this file does:
 * Presents version history and exposes publish / rollback actions for authorized actors.
 * What calls it:
 * The detail view renders this timeline.
 * What it calls:
 * It uses actor-aware mutations against the publish and rollback endpoints.
 * One thing a junior engineer would likely get wrong when writing something similar:
 * Gate buttons in the UI but forget that the backend must still reject the same action.
 */

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiFetch } from "@/hooks/api-client";
import { useActorId } from "@/hooks/use-actor-id";
import type { FeatureConfigVersion } from "@/types/domain";

export function VersionTimeline({
  featureConfigId,
  versions,
}: {
  featureConfigId: string;
  versions: FeatureConfigVersion[];
}) {
  const actorId = useActorId();
  const queryClient = useQueryClient();

  const refresh = async () => {
    await queryClient.invalidateQueries({ queryKey: ["feature-config-detail", actorId, featureConfigId] });
    await queryClient.invalidateQueries({ queryKey: ["feature-configs"] });
  };

  const publishMutation = useMutation({
    mutationFn: (versionId: string) =>
      apiFetch<FeatureConfigVersion>(
        `/api/feature-configs/${featureConfigId}/versions/${versionId}/publish`,
        {
          method: "POST",
          actorId,
        },
      ),
    onSuccess: refresh,
  });

  const rollbackMutation = useMutation({
    mutationFn: (versionId: string) =>
      apiFetch<FeatureConfigVersion>(
        `/api/feature-configs/${featureConfigId}/versions/${versionId}/rollback`,
        {
          method: "POST",
          actorId,
        },
      ),
    onSuccess: refresh,
  });

  return (
    <section className="rounded-[1.75rem] border border-slate-200 bg-white p-6 shadow-sm">
      <div className="mb-5">
        <p className="text-sm font-semibold uppercase tracking-[0.24em] text-teal-700">Version history</p>
        <h2 className="mt-2 text-xl font-semibold tracking-tight text-slate-950">Publish safely or rollback without rewriting history</h2>
      </div>

      <div className="grid gap-4">
        {versions.map((version) => (
          <article className="rounded-[1.5rem] border border-slate-200 bg-slate-50 p-5" key={version.id}>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="flex flex-wrap items-center gap-3">
                  <h3 className="text-lg font-semibold text-slate-950">v{version.versionNumber}</h3>
                  <span className="rounded-full bg-white px-3 py-1 text-xs font-semibold text-slate-700 shadow-sm">
                    {version.status}
                  </span>
                  {version.rollbackFromVersionId ? (
                    <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-orange-800">
                      Rollback clone
                    </span>
                  ) : null}
                </div>
                <p className="mt-3 text-sm leading-6 text-slate-600">{version.changeSummary}</p>
              </div>
              <div className="flex gap-2">
                {version.status === "DRAFT" ? (
                  <button
                    className="rounded-full bg-slate-950 px-4 py-2 text-sm font-semibold text-white disabled:bg-slate-400"
                    disabled={publishMutation.isPending}
                    onClick={() => publishMutation.mutate(version.id)}
                    type="button"
                  >
                    Publish
                  </button>
                ) : version.status !== "ACTIVE" ? (
                  <button
                    className="rounded-full border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 disabled:bg-slate-100"
                    disabled={rollbackMutation.isPending}
                    onClick={() => rollbackMutation.mutate(version.id)}
                    type="button"
                  >
                    Roll back to this
                  </button>
                ) : null}
              </div>
            </div>

            <div className="mt-4 grid gap-3 sm:grid-cols-3">
              <div className="rounded-2xl bg-white px-4 py-3">
                <p className="text-xs uppercase tracking-[0.16em] text-slate-500">Rules</p>
                <p className="mt-2 text-lg font-semibold text-slate-950">{version.document.rules.length}</p>
              </div>
              <div className="rounded-2xl bg-white px-4 py-3">
                <p className="text-xs uppercase tracking-[0.16em] text-slate-500">Created by</p>
                <p className="mt-2 text-sm font-semibold text-slate-950">{version.createdById}</p>
              </div>
              <div className="rounded-2xl bg-white px-4 py-3">
                <p className="text-xs uppercase tracking-[0.16em] text-slate-500">Default variant</p>
                <p className="mt-2 text-lg font-semibold text-slate-950">{version.document.defaultVariant}</p>
              </div>
            </div>
          </article>
        ))}
      </div>

      {publishMutation.error ? <p className="mt-4 text-sm text-rose-700">{publishMutation.error.message}</p> : null}
      {rollbackMutation.error ? <p className="mt-4 text-sm text-rose-700">{rollbackMutation.error.message}</p> : null}
    </section>
  );
}
