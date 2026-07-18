/**
 * What this file does:
 * Stores and fetches audit entries for config mutations and debug evaluation events.
 * What calls it:
 * The audit service and config detail reads use it.
 * What it calls:
 * It reads and writes against the mock database.
 * One thing a junior engineer would likely get wrong when writing something similar:
 * Treat audit logging as optional console output instead of a first-class persistence concern.
 */

import { getMockDb } from "@/lib/data/mock-db";
import type { AuditEntry } from "@/types/domain";

export const auditRepository = {
  listByFeatureConfigId(featureConfigId: string): AuditEntry[] {
    return getMockDb()
      .auditEntries.filter((entry) => entry.featureConfigId === featureConfigId)
      .sort((left, right) => right.createdAt.localeCompare(left.createdAt))
      .map((entry) => structuredClone(entry));
  },

  create(entry: AuditEntry): AuditEntry {
    getMockDb().auditEntries.unshift(structuredClone(entry));
    return structuredClone(entry);
  },
};
