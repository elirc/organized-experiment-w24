"use client";

/**
 * What this file does:
 * Fetches the dashboard payload through React Query.
 * What calls it:
 * The dashboard component uses this hook.
 * What it calls:
 * It uses the shared API client and the actor-id hook.
 * One thing a junior engineer would likely get wrong when writing something similar:
 * Omit actor identity from the query key and accidentally reuse cached data across simulated roles.
 */

import { useQuery } from "@tanstack/react-query";
import { apiFetch } from "@/hooks/api-client";
import { useActorId } from "@/hooks/use-actor-id";
import type { Actor, FeatureConfigListItem } from "@/types/domain";

export interface FeatureConfigsPayload {
  actors: Actor[];
  configs: FeatureConfigListItem[];
}

export function useFeatureConfigs() {
  const actorId = useActorId();

  return useQuery({
    queryKey: ["feature-configs", actorId],
    queryFn: () =>
      apiFetch<FeatureConfigsPayload>("/api/feature-configs", {
        method: "GET",
        actorId,
      }),
  });
}
