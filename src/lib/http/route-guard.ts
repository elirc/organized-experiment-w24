/**
 * What this file does:
 * Provides explicit route-level auth helpers so handlers resolve actors and permissions in one consistent place.
 * What calls it:
 * API route files call these helpers before they touch request bodies or services.
 * What it calls:
 * It uses session resolution and permission assertions.
 * One thing a junior engineer would likely get wrong when writing something similar:
 * Parse and validate the body before checking access, which wastes work and can leak details to unauthorized callers.
 */

import { assertPermission } from "@/lib/auth/permissions";
import { resolveRequestActor } from "@/lib/auth/session";
import type { Actor, Permission } from "@/types/domain";

export function requireActorWithPermission(request: Request, permission: Permission): Actor {
  const session = resolveRequestActor(request);

  // Check permission before any service call so routes fail closed, not after side effects have started.
  assertPermission(session.actor.role, permission);
  return session.actor;
}
