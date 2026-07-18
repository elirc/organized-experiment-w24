"use client";

/**
 * What this file does:
 * Lets the reader switch simulated actors so the same UI can demonstrate different permission outcomes.
 * What calls it:
 * The root layout renders it in the global header.
 * What it calls:
 * It uses Next navigation hooks and shared actor types.
 * One thing a junior engineer would likely get wrong when writing something similar:
 * Hide role-based behavior behind mocks without giving reviewers a way to exercise the auth boundaries.
 */

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import type { Actor } from "@/types/domain";

export function ActorSwitcher({ actors }: { actors: Actor[] }) {
  const pathname = usePathname();
  const router = useRouter();
  const searchParams = useSearchParams();
  const actorId = searchParams.get("asActorId") ?? "actor-admin";

  return (
    <label className="flex items-center gap-3 rounded-full border border-slate-300 bg-white/80 px-4 py-2 text-sm text-slate-700 shadow-sm backdrop-blur">
      <span className="font-medium text-slate-900">Acting as</span>
      <select
        className="rounded-full border border-slate-300 bg-transparent px-3 py-1 text-sm outline-none"
        value={actorId}
        onChange={(event) => {
          const nextParams = new URLSearchParams(searchParams.toString());
          nextParams.set("asActorId", event.target.value);
          router.push(`${pathname}?${nextParams.toString()}`);
        }}
      >
        {actors.map((actor) => (
          <option key={actor.id} value={actor.id}>
            {actor.name} ({actor.role})
          </option>
        ))}
      </select>
    </label>
  );
}
