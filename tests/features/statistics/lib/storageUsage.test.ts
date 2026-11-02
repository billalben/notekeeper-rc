import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  EMPTY_STORAGE_USAGE,
  measureStorageUsage,
  snapshotStorageUsage,
  storageUsageFromBytes,
} from "@/features/statistics/lib/storageUsage";
import {
  estimateBytes,
  measureLocalStorageBytes,
  STORAGE_QUOTA_BYTES,
} from "@/shared/lib/storage";

const ORIGIN_USAGE = 2 * 1024 * 1024;
const ORIGIN_QUOTA = 10 * 1024 * 1024;

const setStorageManager = (value: unknown) => {
  Object.defineProperty(navigator, "storage", {
    configurable: true,
    value,
  });
};

const mockStorageManager = (persisted = true) => {
  const estimate = vi.fn().mockResolvedValue({
    usage: ORIGIN_USAGE,
    quota: ORIGIN_QUOTA,
  });
  const persistedFn = vi.fn().mockResolvedValue(persisted);

  setStorageManager({ estimate, persisted: persistedFn });
  return { estimate, persisted: persistedFn };
};

beforeEach(() => {
  localStorage.clear();
});

afterEach(() => {
  Reflect.deleteProperty(navigator, "storage");
});

describe("storageUsageFromBytes", () => {
  it("reports app bytes against the localStorage budget", () => {
    expect(storageUsageFromBytes(1024)).toEqual({
      supported: true,
      bytes: 1024,
      quota: STORAGE_QUOTA_BYTES,
      percent: (1024 / STORAGE_QUOTA_BYTES) * 100,
      persisted: false,
      originBytes: null,
      originQuota: null,
    });
  });

  it("accepts an explicit quota and browser metadata", () => {
    const usage = storageUsageFromBytes(100, 400, {
      persisted: true,
      originBytes: 200,
      originQuota: 800,
    });

    expect(usage.percent).toBe(25);
    expect(usage.persisted).toBe(true);
    expect(usage.originBytes).toBe(200);
    expect(usage.originQuota).toBe(800);
  });

  it("avoids dividing by a zero quota", () => {
    expect(storageUsageFromBytes(0, 0).percent).toBe(0);
  });
});

describe("snapshotStorageUsage", () => {
  it("reads the persisted localStorage payload synchronously", () => {
    localStorage.setItem("noteKeeperDB", '{"state":{}}');

    expect(snapshotStorageUsage()).toEqual(
      storageUsageFromBytes(measureLocalStorageBytes()),
    );
  });

  it("reports unsupported storage when access is blocked", () => {
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new DOMException("blocked", "SecurityError");
    });

    expect(snapshotStorageUsage()).toEqual(EMPTY_STORAGE_USAGE);
  });
});

describe("measureStorageUsage", () => {
  it("combines localStorage bytes with the browser estimate and persistence", async () => {
    const { estimate, persisted } = mockStorageManager(true);
    localStorage.setItem("a", "1234");

    const usage = await measureStorageUsage();

    expect(estimate).toHaveBeenCalledTimes(1);
    expect(persisted).toHaveBeenCalledTimes(1);
    expect(usage).toEqual({
      supported: true,
      bytes: estimateBytes("a") + estimateBytes("1234"),
      quota: STORAGE_QUOTA_BYTES,
      percent:
        ((estimateBytes("a") + estimateBytes("1234")) / STORAGE_QUOTA_BYTES) *
        100,
      persisted: true,
      originBytes: ORIGIN_USAGE,
      originQuota: ORIGIN_QUOTA,
    });
  });

  it("falls back when the browser estimate rejects", async () => {
    const estimate = vi
      .fn()
      .mockRejectedValue(new DOMException("nope", "UnknownError"));
    const persisted = vi.fn().mockResolvedValue(false);
    setStorageManager({ estimate, persisted });

    const usage = await measureStorageUsage();

    expect(usage).toEqual({
      ...storageUsageFromBytes(measureLocalStorageBytes()),
      persisted: false,
    });
  });

  it("works when the Storage API is unavailable", async () => {
    setStorageManager(undefined);

    expect(await measureStorageUsage()).toEqual(
      storageUsageFromBytes(measureLocalStorageBytes()),
    );
  });

  it("reports unsupported storage when access is blocked", async () => {
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new DOMException("blocked", "SecurityError");
    });

    expect(await measureStorageUsage()).toEqual(EMPTY_STORAGE_USAGE);
  });
});
