import { matchRoutes } from "react-router";
import { describe, expect, it } from "vitest";
import type { WorkspaceRouteHandle } from "@/app/router/handles";
import { appRoutes } from "@/app/router/routes";

const matchPath = (path: string) => matchRoutes(appRoutes, path);

const handlesAt = (path: string): WorkspaceRouteHandle[] =>
  (matchPath(path) ?? []).flatMap((match) => {
    const handle = match.route.handle as WorkspaceRouteHandle | undefined;
    return handle ? [handle] : [];
  });

const paramsAt = (path: string): Record<string, string | undefined> =>
  Object.assign({}, ...(matchPath(path) ?? []).map((match) => match.params));

describe("workspace routes", () => {
  it("matches every static base", () => {
    for (const base of [
      "all",
      "recent",
      "pinned",
      "favorites",
      "stats",
      "trash",
      "archive",
    ]) {
      expect(handlesAt(`/${base}`)).toContainEqual({ kind: "base", base });
    }
  });

  it("matches a notebook base with its id", () => {
    expect(paramsAt("/notebooks/nb1")).toMatchObject({ notebookId: "nb1" });
    expect(handlesAt("/notebooks/nb1")).toContainEqual({
      kind: "base",
      base: "notebook",
    });
  });

  it("matches existing notes on any base", () => {
    expect(paramsAt("/all/note/n1")).toMatchObject({ noteId: "n1" });
    expect(handlesAt("/all/note/n1")).toContainEqual({ kind: "note" });

    expect(paramsAt("/stats/note/n1")).toMatchObject({ noteId: "n1" });
    expect(handlesAt("/stats/note/n1")).toContainEqual({ kind: "note" });
  });

  it("matches a new-note draft", () => {
    expect(handlesAt("/all/note/new")).toContainEqual({ kind: "draft" });
    expect(handlesAt("/notebooks/nb1/note/new")).toContainEqual({
      kind: "draft",
    });
  });

  it("matches overlays on a base and on a note", () => {
    expect(handlesAt("/all/settings/data")).toContainEqual({
      kind: "settings",
    });
    expect(paramsAt("/all/settings/data")).toMatchObject({ section: "data" });

    expect(handlesAt("/all/note/n1/search")).toContainEqual({
      kind: "search",
    });
    expect(handlesAt("/all/note/n1/shortcuts")).toContainEqual({
      kind: "shortcuts",
    });
  });

  it("keeps root note and settings links so they can be redirected", () => {
    expect(matchPath("/note/n1")).not.toBeNull();
    expect(matchPath("/settings/data")).not.toBeNull();
  });

  it("keeps the index and catch-all redirects", () => {
    expect(matchPath("/")).not.toBeNull();
    expect(matchPath("/definitely-not-a-route")).not.toBeNull();
  });

  it("leaves unmatched paths to the catch-all redirect", () => {
    const matches = matchPath("/all/unknown/segment");
    expect(matches?.at(-1)?.route.path).toBe("*");
  });
});
