/**
 * What this file does:
 * Centralizes role-to-permission mapping for API routes and service entry points.
 * What calls it:
 * Session/auth helpers and route handlers use these guards before business logic runs.
 * What it calls:
 * It depends only on shared domain types.
 * One thing a junior engineer would likely get wrong when writing something similar:
 * Scatter inline role checks across pages and routes so one endpoint eventually forgets to enforce the same policy.
 */

import type { Permission, PlatformRole } from "@/types/domain";

const rolePermissions: Record<PlatformRole, Permission[]> = {
  PLATFORM_ADMIN: [
    "configs:read",
    "configs:write",
    "versions:create",
    "versions:publish",
    "versions:rollback",
    "evaluations:debug",
    "audit:read",
  ],
  RELEASE_MANAGER: [
    "configs:read",
    "configs:write",
    "versions:create",
    "versions:publish",
    "versions:rollback",
    "evaluations:debug",
    "audit:read",
  ],
  ANALYST: ["configs:read", "evaluations:debug", "audit:read"],
  SUPPORT_VIEWER: ["configs:read"],
};

export function hasPermission(role: PlatformRole, permission: Permission): boolean {
  return rolePermissions[role].includes(permission);
}

export function assertPermission(role: PlatformRole, permission: Permission): void {
  if (!hasPermission(role, permission)) {
    throw new Error(`FORBIDDEN:${permission}`);
  }
}
