"use client";

/**
 * What this file does:
 * Displays the dashboard list of configs and links into deeper config detail pages.
 * What calls it:
 * The home page renders this component.
 * What it calls:
 * It uses the dashboard query hook and the create-config form.
 * One thing a junior engineer would likely get wrong when writing something similar:
 * Fetch config data in multiple sibling components and lose control over loading, error, and cache behavior.
 */

import Link from "next/link";
import { CreateConfigForm } from "@/components/feature-configs/create-config-form";
import { useActorId } from "@/hooks/use-actor-id";
import { useFeatureConfigs } from "@/hooks/use-feature-configs";

export function FeatureConfigDashboard() {
  const actorId = useActorId();
  const { data, isLoading, error } = useFeatureConfigs();

  return (
    <section className="mt-6 grid gap-6 lg:grid-cols-[1.4fr_0.9fr]">
      <div className="rounded-[1.75rem] border border-white/80 bg-white/80 p-6 shadow-sm backdrop-blur">
        <div className="mb-6 flex items-end justify-between gap-4">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.24em] text-teal-700">Config catalog</p>
            <h2 className="mt-2 text-2xl font-semibold tracking-tight text-slate-950">
              Versioned configs and live rollout posture
            </h2>
          </div>
          <div className="rounded-full bg-slate-100 px-4 py-2 text-sm text-slate-600">
            {data?.configs.length ?? 0} configs
          </div>
        </div>

        {isLoading ? <p className="text-sm text-slate-600">Loading configs...</p> : null}
        {error ? <p className="text-sm text-rose-700">{error.message}</p> : null}

        <div className="grid gap-4">
          {data?.configs.map((config) => (
            <Link
              className="group rounded-[1.5rem] border border-slate-200 bg-slate-50 p-5 transition hover:-translate-y-0.5 hover:border-slate-300 hover:bg-white"
              href={`/feature-configs/${config.id}?asActorId=${actorId}`}
              key={config.id}
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="font-mono text-xs uppercase tracking-[0.18em] text-slate-500">
                    {config.key}
                  </p>
                  <h3 className="mt-2 text-xl font-semibold tracking-tight text-slate-950">
                    {config.name}
                  </h3>
                  <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">
                    {config.description}
                  </p>
                </div>
                <span className="rounded-full bg-white px-3 py-1 text-xs font-semibold text-orange-700 shadow-sm">
                  {config.ownerTeam}
                </span>
              </div>

              <div className="mt-5 grid gap-3 sm:grid-cols-3">
                <div className="rounded-2xl bg-white px-4 py-3">
                  <p className="text-xs uppercase tracking-[0.16em] text-slate-500">Active version</p>
                  <p className="mt-2 text-lg font-semibold text-slate-950">
                    {config.activeVersionNumber ? `v${config.activeVersionNumber}` : "None"}
                  </p>
                </div>
                <div className="rounded-2xl bg-white px-4 py-3">
                  <p className="text-xs uppercase tracking-[0.16em] text-slate-500">Draft versions</p>
                  <p className="mt-2 text-lg font-semibold text-slate-950">{config.draftVersionCount}</p>
                </div>
                <div className="rounded-2xl bg-white px-4 py-3">
                  <p className="text-xs uppercase tracking-[0.16em] text-slate-500">Active rules</p>
                  <p className="mt-2 text-lg font-semibold text-slate-950">{config.activeRuleCount}</p>
                </div>
              </div>
            </Link>
          ))}
        </div>
      </div>

      <CreateConfigForm />
    </section>
  );
}
