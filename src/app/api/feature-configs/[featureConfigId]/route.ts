/**
 * What this file does:
 * Returns the detail payload for a single feature config, including versions and audit history.
 * What calls it:
 * The feature-config detail page and its React Query hook call this route.
 * What it calls:
 * It uses route auth helpers and the feature config service.
 * One thing a junior engineer would likely get wrong when writing something similar:
 * Load versions and audits from separate client requests without realizing the page now has a consistency window.
 */

import { mapDomainError, ok } from "@/lib/http/api-response";
import { requireActorWithPermission } from "@/lib/http/route-guard";
import { featureConfigService } from "@/services/feature-config-service";

interface RouteContext {
  params: Promise<{ featureConfigId: string }>;
}

export async function GET(request: Request, context: RouteContext) {
  try {
    requireActorWithPermission(request, "configs:read");
    const { featureConfigId } = await context.params;

    return ok(featureConfigService.getConfigDetail(featureConfigId));
  } catch (error) {
    return mapDomainError(error);
  }
}
