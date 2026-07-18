/**
 * What this file does:
 * Resolves the current actor for a request using a lightweight demo-session mechanism.
 * What calls it:
 * API route handlers call this before permission checks, and UI surfaces use the same actor catalog for switching roles.
 * What it calls:
 * It reads actor records through the user repository.
 * One thing a junior engineer would likely get wrong when writing something similar:
 * Mix identity lookup with permission rules and make it impossible to reason about whether a failure is "not logged in" or "not allowed."
 */

import { userRepository } from "@/repositories/user-repository";
import type { Actor } from "@/types/domain";

export interface SessionContext {
  actor: Actor;
  source: "header" | "query" | "default";
}

export function resolveRequestActor(request: Request): SessionContext {
  const url = new URL(request.url);
  const actorIdFromHeader = request.headers.get("x-demo-actor-id");
  const actorIdFromQuery = url.searchParams.get("asActorId");
  const actorId = actorIdFromHeader ?? actorIdFromQuery ?? "actor-admin";
  const source = actorIdFromHeader
    ? "header"
    : actorIdFromQuery
      ? "query"
      : "default";

  const actor = userRepository.getById(actorId);

  if (!actor) {
    throw new Error(`UNAUTHENTICATED:${actorId}`);
  }

  return { actor, source };
}
