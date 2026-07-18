"use client";

/**
 * What this file does:
 * Fetches a single config detail payload, including versions and audit history.
 * What calls it:
 * The detail page uses this hook.
 * What it calls:
 * It uses the shared API client and the actor-id hook.
 * One thing a junior engineer would likely get wrong when writing something similar:
 * Keep the detail query key too broad and accidentally show one config's versions on another config page.
 */

import { useQuery } from "@tanstack/react-query";
import { apiFetch } from "@/hooks/api-client";
import { useActorId } from "@/hooks/use-actor-id";
import type { FeatureConfigDetail } from "@/types/domain";

export function useFeatureConfigDetail(featureConfigId: string) {
  const actorId = useActorId();

  return useQuery({
    queryKey: ["feature-config-detail", actorId, featureConfigId],
    queryFn: () =>
      apiFetch<FeatureConfigDetail>(`/api/feature-configs/${featureConfigId}`, {
        method: "GET",
        actorId,
      }),
  });
}
