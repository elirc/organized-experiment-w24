"use client";

/**
 * What this file does:
 * Renders the create-config form and posts new config records through the API boundary.
 * What calls it:
 * The dashboard component renders this form.
 * What it calls:
 * It uses React Query mutations, the shared API client, and actor context from the URL.
 * One thing a junior engineer would likely get wrong when writing something similar:
 * Skip the API route and write directly into a mock store from the component, which teaches the wrong architecture.
 */

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { apiFetch } from "@/hooks/api-client";
import { useActorId } from "@/hooks/use-actor-id";
import type { FeatureConfig } from "@/types/domain";

const initialForm = {
  key: "",
  name: "",
  description: "",
  ownerTeam: "",
};

export function CreateConfigForm() {
  const actorId = useActorId();
  const queryClient = useQueryClient();
  const [form, setForm] = useState(initialForm);

  const mutation = useMutation({
    mutationFn: () =>
      apiFetch<FeatureConfig>("/api/feature-configs", {
        method: "POST",
        actorId,
        body: JSON.stringify(form),
      }),
    onSuccess: async () => {
      setForm(initialForm);
      await queryClient.invalidateQueries({ queryKey: ["feature-configs"] });
    },
  });

  return (
    <section className="rounded-[1.75rem] border border-orange-200 bg-white p-6 shadow-sm">
      <div className="mb-5">
        <p className="text-sm font-semibold uppercase tracking-[0.24em] text-orange-700">Create config</p>
        <h2 className="mt-2 text-xl font-semibold tracking-tight text-slate-950">Author a new config shell</h2>
        <p className="mt-2 text-sm leading-6 text-slate-600">
          The actual rules live in versions, so this form creates the stable container that later versions attach to.
        </p>
      </div>

      <div className="grid gap-4">
        <input
          className="rounded-2xl border border-slate-300 px-4 py-3 outline-none ring-0"
          placeholder="config_key"
          value={form.key}
          onChange={(event) => setForm((current) => ({ ...current, key: event.target.value }))}
        />
        <input
          className="rounded-2xl border border-slate-300 px-4 py-3 outline-none ring-0"
          placeholder="Human-readable name"
          value={form.name}
          onChange={(event) => setForm((current) => ({ ...current, name: event.target.value }))}
        />
        <input
          className="rounded-2xl border border-slate-300 px-4 py-3 outline-none ring-0"
          placeholder="Owner team"
          value={form.ownerTeam}
          onChange={(event) =>
            setForm((current) => ({ ...current, ownerTeam: event.target.value }))
          }
        />
        <textarea
          className="min-h-28 rounded-2xl border border-slate-300 px-4 py-3 outline-none ring-0"
          placeholder="What behavior this config controls"
          value={form.description}
          onChange={(event) =>
            setForm((current) => ({ ...current, description: event.target.value }))
          }
        />
        <button
          className="rounded-full bg-slate-950 px-5 py-3 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:bg-slate-400"
          disabled={mutation.isPending}
          onClick={() => mutation.mutate()}
          type="button"
        >
          {mutation.isPending ? "Creating..." : "Create config"}
        </button>
        {mutation.error ? (
          <p className="text-sm text-rose-700">{mutation.error.message}</p>
        ) : null}
      </div>
    </section>
  );
}
