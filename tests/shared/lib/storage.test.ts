import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  estimateBytes,
  formatBytes,
  isLocalStorageAvailable,
  isStorageUsageWarning,
  measureLocalStorageBytes,
} from "@/shared/lib/storage";

beforeEach(() => {
  localStorage.clear();
});

describe("estimateBytes", () => {
  it("counts UTF-8 bytes", () => {
    expect(estimateBytes("abc")).toBe(3);
    expect(estimateBytes("é")).toBe(2);
    expect(estimateBytes("😀")).toBe(4);
  });
});

describe("measureLocalStorageBytes", () => {
  it("counts every key and value", () => {
    localStorage.setItem("a", "1234");
    localStorage.setItem("bc", "é");

    expect(measureLocalStorageBytes()).toBe(
      estimateBytes("a") +
        estimateBytes("1234") +
        estimateBytes("bc") +
        estimateBytes("é"),
    );
  });

  it("reports zero when nothing is stored", () => {
    expect(measureLocalStorageBytes()).toBe(0);
  });

  it("reports zero when storage is blocked", () => {
    vi.spyOn(Storage.prototype, "length", "get").mockImplementation(() => {
      throw new DOMException("blocked", "SecurityError");
    });

    expect(measureLocalStorageBytes()).toBe(0);
  });
});

describe("formatBytes", () => {
  it("formats bytes, kilobytes, and megabytes", () => {
    expect(formatBytes(0)).toBe("0 B");
    expect(formatBytes(1023)).toBe("1023 B");
    expect(formatBytes(1024)).toBe("1.0 KB");
    expect(formatBytes(1536)).toBe("1.5 KB");
    expect(formatBytes(1024 * 1024)).toBe("1.00 MB");
    expect(formatBytes(1.5 * 1024 * 1024)).toBe("1.50 MB");
  });
});

describe("isStorageUsageWarning", () => {
  it("warns at or above the warning ratio", () => {
    expect(isStorageUsageWarning(79.9)).toBe(false);
    expect(isStorageUsageWarning(80)).toBe(true);
    expect(isStorageUsageWarning(100)).toBe(true);
  });
});

describe("isLocalStorageAvailable", () => {
  it("is true when storage is writable", () => {
    expect(isLocalStorageAvailable()).toBe(true);
  });

  it("is false when storage access is blocked", () => {
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new DOMException("blocked", "SecurityError");
    });
    expect(isLocalStorageAvailable()).toBe(false);
  });

  it("is true when only the quota is exceeded", () => {
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new DOMException("full", "QuotaExceededError");
    });
    expect(isLocalStorageAvailable()).toBe(true);
  });
});
