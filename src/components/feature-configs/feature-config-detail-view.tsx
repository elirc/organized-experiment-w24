"use client";

/**
 * What this file does:
 * Composes the detail screen for one feature config.
 * What calls it:
 * The dynamic detail page renders this component.
 * What it calls:
 * It uses the detail query hook plus the version, audit, and evaluation child components.
 * One thing a junior engineer would likely get wrong when writing something similar:
 * Mix the version form, simulator, audit rendering, and data fetch into one giant page file that becomes impossible to review.
 */

import Link from "next/link";
import { CreateVersionForm } from "@/components/feature-configs/create-version-form";
import { EvaluationSimulator } from "@/components/feature-configs/evaluation-simulator";
import { VersionTimeline } from "@/components/feature-configs/version-timeline";
import { useActorId } from "@/hooks/use-actor-id";
import { useFeatureConfigDetail } from "@/hooks/use-feature-config-detail";

export function FeatureConfigDetailView({ featureConfigId }: { featureConfigId: string }) {
  const actorId = useActorId();
  const { data, isLoading, error } = useFeatureConfigDetail(featureConfigId);

  if (isLoading) {
    return <p className="text-sm text-slate-600">Loading config detail...</p>;
  }

  if (error || !data) {
    return <p className="text-sm text-rose-700">{error?.message ?? "Config not found."}</p>;
  }

  return (
    <div className="grid gap-6">
      <Link
        className="inline-flex w-fit rounded-full border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 shadow-sm"
        href={`/?asActorId=${actorId}`}
      >
        Back to dashboard
      </Link>

      <section className="rounded-[1.75rem] border border-white/80 bg-white/80 p-6 shadow-sm">
        <p className="font-mono text-xs uppercase tracking-[0.18em] text-slate-500">{data.config.key}</p>
        <div className="mt-3 flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="text-3xl font-semibold tracking-tight text-slate-950">{data.config.name}</h1>
            <p className="mt-3 max-w-3xl text-sm leading-6 text-slate-600">{data.config.description}</p>
          </div>
          <div className="rounded-[1.5rem] border border-orange-200 bg-amber-50 px-5 py-4 text-sm text-slate-700">
            <p className="text-xs uppercase tracking-[0.16em] text-orange-700">Owner team</p>
            <p className="mt-2 text-base font-semibold text-slate-950">{data.config.ownerTeam}</p>
          </div>
        </div>
      </section>

      <div className="grid gap-6 xl:grid-cols-[1.2fr_0.8fr]">
        <VersionTimeline featureConfigId={featureConfigId} versions={data.versions} />
        <CreateVersionForm featureConfigId={featureConfigId} />
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.15fr_0.85fr]">
        <EvaluationSimulator featureConfigId={featureConfigId} />
        <section className="rounded-[1.75rem] border border-slate-200 bg-white p-6 shadow-sm">
          <div className="mb-5">
            <p className="text-sm font-semibold uppercase tracking-[0.24em] text-teal-700">Audit trail</p>
            <h2 className="mt-2 text-xl font-semibold tracking-tight text-slate-950">Operational history</h2>
          </div>
          <div className="grid gap-3">
            {data.auditTrail.map((entry) => (
              <article className="rounded-[1.25rem] border border-slate-200 bg-slate-50 p-4" key={entry.id}>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold text-slate-950">{entry.action}</p>
                    <p className="mt-2 text-sm leading-6 text-slate-600">{entry.summary}</p>
                  </div>
                  <span className="rounded-full bg-white px-3 py-1 text-xs font-semibold text-slate-700">
                    {entry.actorId}
                  </span>
                </div>
              </article>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
