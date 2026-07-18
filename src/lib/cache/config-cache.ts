/**
 * What this file does:
 * Keeps a short-lived in-memory cache of active config snapshots so evaluation requests avoid repeated repository scans.
 * What calls it:
 * Evaluation services read through it, and publish/rollback flows invalidate it.
 * What it calls:
 * It stores feature version snapshots and does not reach back into repositories itself.
 * One thing a junior engineer would likely get wrong when writing something similar:
 * Cache mutable objects by reference and then accidentally mutate the same object that "represents" the database.
 */

import "server-only";

import type { FeatureConfigVersion } from "@/types/domain";

interface CacheEntry {
  expiresAt: number;
  version: FeatureConfigVersion;
}

const TTL_MS = 30_000;

declare global {
  var __W24_CONFIG_CACHE__: Map<string, CacheEntry> | undefined;
}

function getCacheStore(): Map<string, CacheEntry> {
  if (!globalThis.__W24_CONFIG_CACHE__) {
    globalThis.__W24_CONFIG_CACHE__ = new Map<string, CacheEntry>();
  }

  return globalThis.__W24_CONFIG_CACHE__;
}

export function readCachedActiveVersion(featureKey: string): FeatureConfigVersion | null {
  const entry = getCacheStore().get(featureKey);

  if (!entry) {
    return null;
  }

  if (Date.now() > entry.expiresAt) {
    getCacheStore().delete(featureKey);
    return null;
  }

  return structuredClone(entry.version);
}

export function writeCachedActiveVersion(
  featureKey: string,
  version: FeatureConfigVersion,
): void {
  getCacheStore().set(featureKey, {
    expiresAt: Date.now() + TTL_MS,
    version: structuredClone(version),
  });
}

export function invalidateFeatureCache(featureKey: string): void {
  getCacheStore().delete(featureKey);
}
