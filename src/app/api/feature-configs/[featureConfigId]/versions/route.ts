/**
 * What this file does:
 * Creates new draft versions for an existing config.
 * What calls it:
 * The create-version form posts here from the detail screen.
 * What it calls:
 * It uses auth helpers, request parsing, and the feature config service.
 * One thing a junior engineer would likely get wrong when writing something similar:
 * Allow version creation for read-only roles because the UI already hid the button.
 */

import { mapDomainError, ok } from "@/lib/http/api-response";
import { requireActorWithPermission } from "@/lib/http/route-guard";
import { featureConfigService } from "@/services/feature-config-service";

interface RouteContext {
  params: Promise<{ featureConfigId: string }>;
}

export async function POST(request: Request, context: RouteContext) {
  try {
    const actor = requireActorWithPermission(request, "versions:create");
    const payload = await request.json();
    const { featureConfigId } = await context.params;

    return ok(featureConfigService.createVersion(actor, featureConfigId, payload), 201);
  } catch (error) {
    return mapDomainError(error);
  }
}
