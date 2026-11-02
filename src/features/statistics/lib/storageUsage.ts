import {
  isLocalStorageAvailable,
  measureLocalStorageBytes,
  STORAGE_QUOTA_BYTES,
} from "@/shared/lib/storage";
import { getPersistentStorageStatus } from "@/shared/lib/persistentStorage";

export interface StorageUsage {
  supported: boolean;
  bytes: number;
  quota: number;
  percent: number;
  persisted: boolean;
  /** Usage and quota for the whole origin, including the service-worker cache. */
  originBytes: number | null;
  originQuota: number | null;
}

export const EMPTY_STORAGE_USAGE: StorageUsage = {
  supported: false,
  bytes: 0,
  quota: STORAGE_QUOTA_BYTES,
  percent: 0,
  persisted: false,
  originBytes: null,
  originQuota: null,
};

interface StorageUsageOptions {
  persisted?: boolean;
  originBytes?: number | null;
  originQuota?: number | null;
}

export const storageUsageFromBytes = (
  bytes: number,
  quota: number = STORAGE_QUOTA_BYTES,
  options: StorageUsageOptions = {},
): StorageUsage => ({
  supported: true,
  bytes,
  quota,
  percent: quota > 0 ? (bytes / quota) * 100 : 0,
  persisted: options.persisted ?? false,
  originBytes: options.originBytes ?? null,
  originQuota: options.originQuota ?? null,
});

interface OriginStorageEstimate {
  bytes: number;
  quota: number;
}

const readOriginStorageEstimate =
  async (): Promise<OriginStorageEstimate | null> => {
    if (typeof navigator === "undefined" || !navigator.storage?.estimate) {
      return null;
    }

    try {
      const { usage, quota } = await navigator.storage.estimate();
      if (typeof usage !== "number" || typeof quota !== "number") return null;
      if (quota <= 0) return null;

      return { bytes: Math.max(0, usage), quota };
    } catch {
      return null;
    }
  };

/** Cheap synchronous sample for first paint, before the async estimate lands. */
export const snapshotStorageUsage = (): StorageUsage => {
  if (!isLocalStorageAvailable()) return EMPTY_STORAGE_USAGE;
  return storageUsageFromBytes(measureLocalStorageBytes());
};

/**
 * Measure the app's own `localStorage` payload, plus the browser's origin-wide
 * estimate and persistence status. `localStorage` has its own small budget
 * (~5 MB), so the warning percentage deliberately stays relative to that
 * rather than the much larger origin quota reported by `estimate()`.
 */
export const measureStorageUsage = async (): Promise<StorageUsage> => {
  if (!isLocalStorageAvailable()) return EMPTY_STORAGE_USAGE;

  const [origin, persistence] = await Promise.all([
    readOriginStorageEstimate(),
    getPersistentStorageStatus(),
  ]);

  return storageUsageFromBytes(
    measureLocalStorageBytes(),
    STORAGE_QUOTA_BYTES,
    {
      persisted: persistence.persisted,
      originBytes: origin?.bytes ?? null,
      originQuota: origin?.quota ?? null,
    },
  );
};
