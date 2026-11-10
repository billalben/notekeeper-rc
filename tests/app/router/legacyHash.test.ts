import { beforeEach, describe, expect, it } from "vitest";
import { legacyHashToPath, redirectLegacyHash } from "@/app/router/legacyHash";

beforeEach(() => {
  window.history.replaceState(null, "", "/");
});

describe("legacyHashToPath", () => {
  it("maps top-level views", () => {
    expect(legacyHashToPath("#/all")).toBe("/all");
    expect(legacyHashToPath("#/recent")).toBe("/recent");
    expect(legacyHashToPath("#/pinned")).toBe("/pinned");
    expect(legacyHashToPath("#/stats")).toBe("/stats");
  });

  it("maps notebook and note routes", () => {
    expect(legacyHashToPath("#/notebooks/nb1")).toBe("/notebooks/nb1");
    expect(legacyHashToPath("#/notebooks/nb1/note/n1")).toBe(
      "/notebooks/nb1/note/n1",
    );
    expect(legacyHashToPath("#/notebooks/nb1/note/new")).toBe(
      "/notebooks/nb1/note/new",
    );
  });

  it("canonicalizes root note routes onto /all", () => {
    expect(legacyHashToPath("#/note/n1")).toBe("/all/note/n1");
    expect(legacyHashToPath("#/note/n1/search")).toBe("/all/note/n1/search");
  });

  it("maps overlays and validates settings sections", () => {
    expect(legacyHashToPath("#/all/settings/data")).toBe("/all/settings/data");
    expect(legacyHashToPath("#/settings/data")).toBe("/all/settings/data");
    expect(legacyHashToPath("#/settings/bogus")).toBe("/all/settings/general");
    expect(legacyHashToPath("#/search")).toBe("/all/search");
    expect(legacyHashToPath("#/shortcuts")).toBe("/all/shortcuts");
  });

  it("keeps note overlays", () => {
    expect(legacyHashToPath("#/all/note/n1/settings/data")).toBe(
      "/all/note/n1/settings/data",
    );
    expect(legacyHashToPath("#/all/note/n1/shortcuts")).toBe(
      "/all/note/n1/shortcuts",
    );
  });

  it("normalizes trailing slashes and encoded ids", () => {
    expect(legacyHashToPath("#/all/")).toBe("/all");
    expect(legacyHashToPath("#/notebooks/note%20book")).toBe(
      "/notebooks/note%20book",
    );
  });

  it("redirects unknown hash routes to /all", () => {
    expect(legacyHashToPath("#/bogus")).toBe("/all");
    expect(legacyHashToPath("#/")).toBe("/all");
  });

  it("ignores non-route hashes and empty input", () => {
    expect(legacyHashToPath("")).toBeNull();
    expect(legacyHashToPath("#")).toBeNull();
    expect(legacyHashToPath("#section")).toBeNull();
  });
});

describe("redirectLegacyHash", () => {
  it("rewrites the hash into a browser path and keeps the query string", () => {
    window.history.replaceState(null, "", "/?tag=work#/notebooks/nb1/note/n1");

    expect(redirectLegacyHash()).toBe(true);
    expect(window.location.pathname).toBe("/notebooks/nb1/note/n1");
    expect(window.location.search).toBe("?tag=work");
    expect(window.location.hash).toBe("");
  });

  it("does nothing when there is no hash", () => {
    window.history.replaceState(null, "", "/all");

    expect(redirectLegacyHash()).toBe(false);
    expect(window.location.pathname).toBe("/all");
  });

  it("leaves non-route hashes alone", () => {
    window.history.replaceState(null, "", "/all#section");

    expect(redirectLegacyHash()).toBe(false);
    expect(window.location.hash).toBe("#section");
  });
});
