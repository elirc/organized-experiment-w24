/**
 * What this file does:
 * Lists configs for the dashboard and accepts config-creation requests.
 * What calls it:
 * The dashboard React Query hooks call GET, and the create-config form calls POST.
 * What it calls:
 * It uses route auth helpers, the feature config service, and shared API response helpers.
 * One thing a junior engineer would likely get wrong when writing something similar:
 * Put creation logic here directly and force the detail route to re-implement the same business rules later.
 */

import { mapDomainError, ok } from "@/lib/http/api-response";
import { requireActorWithPermission } from "@/lib/http/route-guard";
import { featureConfigService } from "@/services/feature-config-service";

export async function GET(request: Request) {
  try {
    requireActorWithPermission(request, "configs:read");

    return ok({
      actors: featureConfigService.listActors(),
      configs: featureConfigService.listConfigs(),
    });
  } catch (error) {
    return mapDomainError(error);
  }
}

export async function POST(request: Request) {
  try {
    const actor = requireActorWithPermission(request, "configs:write");
    const payload = await request.json();
    const created = featureConfigService.createConfig(actor, payload);

    return ok(created, 201);
  } catch (error) {
    return mapDomainError(error);
  }
}
