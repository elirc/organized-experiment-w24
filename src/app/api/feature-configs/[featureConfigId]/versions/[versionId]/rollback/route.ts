/**
 * What this file does:
 * Creates a new active rollback version cloned from a historical release.
 * What calls it:
 * The version timeline UI posts here when an authorized actor requests rollback.
 * What it calls:
 * It relies on route auth helpers and the feature config service.
 * One thing a junior engineer would likely get wrong when writing something similar:
 * Mutate the old historical version back to ACTIVE instead of creating a new rollback record and preserving the timeline.
 */

import { mapDomainError, ok } from "@/lib/http/api-response";
import { requireActorWithPermission } from "@/lib/http/route-guard";
import { featureConfigService } from "@/services/feature-config-service";

interface RouteContext {
  params: Promise<{ featureConfigId: string; versionId: string }>;
}

export async function POST(request: Request, context: RouteContext) {
  try {
    const actor = requireActorWithPermission(request, "versions:rollback");
    const { featureConfigId, versionId } = await context.params;

    return ok(featureConfigService.rollbackVersion(actor, featureConfigId, versionId));
  } catch (error) {
    return mapDomainError(error);
  }
}
