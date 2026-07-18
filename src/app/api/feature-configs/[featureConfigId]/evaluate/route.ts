/**
 * What this file does:
 * Runs a debug evaluation for the active config version and returns a rule-by-rule explanation trace.
 * What calls it:
 * The simulator UI posts here from the detail page.
 * What it calls:
 * It uses route auth helpers and the evaluation service.
 * One thing a junior engineer would likely get wrong when writing something similar:
 * Evaluate against an arbitrary draft version by default and confuse "what is live" with "what is being edited."
 */

import { mapDomainError, ok } from "@/lib/http/api-response";
import { requireActorWithPermission } from "@/lib/http/route-guard";
import { evaluationService } from "@/services/evaluation-service";

interface RouteContext {
  params: Promise<{ featureConfigId: string }>;
}

export async function POST(request: Request, context: RouteContext) {
  try {
    const actor = requireActorWithPermission(request, "evaluations:debug");
    const payload = await request.json();
    const { featureConfigId } = await context.params;

    return ok(evaluationService.debugEvaluate(actor, featureConfigId, payload));
  } catch (error) {
    return mapDomainError(error);
  }
}
