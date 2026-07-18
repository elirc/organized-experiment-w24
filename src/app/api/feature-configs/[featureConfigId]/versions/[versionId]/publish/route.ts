/**
 * What this file does:
 * Publishes a draft version and makes it the new active snapshot.
 * What calls it:
 * The version timeline UI posts here when an authorized actor clicks publish.
 * What it calls:
 * It relies on route auth helpers and the feature config service.
 * One thing a junior engineer would likely get wrong when writing something similar:
 * Expose publish as a GET route because "it just toggles a flag," which quietly breaks HTTP semantics and caching assumptions.
 */

import { mapDomainError, ok } from "@/lib/http/api-response";
import { requireActorWithPermission } from "@/lib/http/route-guard";
import { featureConfigService } from "@/services/feature-config-service";

interface RouteContext {
  params: Promise<{ featureConfigId: string; versionId: string }>;
}

export async function POST(request: Request, context: RouteContext) {
  try {
    const actor = requireActorWithPermission(request, "versions:publish");
    const { featureConfigId, versionId } = await context.params;

    return ok(featureConfigService.publishVersion(actor, featureConfigId, versionId));
  } catch (error) {
    return mapDomainError(error);
  }
}
