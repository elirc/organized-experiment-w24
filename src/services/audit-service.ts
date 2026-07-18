/**
 * What this file does:
 * Provides a small application service for writing audit events with consistent IDs and timestamps.
 * What calls it:
 * Feature config and evaluation services call this after successful domain actions.
 * What it calls:
 * It delegates persistence to the audit repository.
 * One thing a junior engineer would likely get wrong when writing something similar:
 * Skip audit records on "internal" actions like rollback because the UI change already looked correct.
 */

import { auditRepository } from "@/repositories/audit-repository";
import type { AuditAction, AuditEntry, Actor } from "@/types/domain";

let auditCounter = 100;

export const auditService = {
  listByFeatureConfigId(featureConfigId: string) {
    return auditRepository.listByFeatureConfigId(featureConfigId);
  },

  record(args: {
    action: AuditAction;
    actor: Actor;
    featureConfigId: string;
    versionId: string | null;
    summary: string;
    metadata?: Record<string, unknown>;
  }): AuditEntry {
    const entry: AuditEntry = {
      id: `audit-${auditCounter++}`,
      action: args.action,
      actorId: args.actor.id,
      featureConfigId: args.featureConfigId,
      versionId: args.versionId,
      summary: args.summary,
      metadata: args.metadata ?? {},
      createdAt: new Date().toISOString(),
    };

    return auditRepository.create(entry);
  },
};
