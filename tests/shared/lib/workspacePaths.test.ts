import { describe, expect, it } from "vitest";
import {
  appendOverlay,
  basePath,
  getNoteParam,
  getTags,
  isOverlayPath,
  notePath,
  pathBase,
  stripNote,
  stripOverlay,
  toBaseView,
  toMainView,
  withNote,
  withSearch,
  withTags,
} from "@/shared/lib/workspacePaths";

describe("basePath", () => {
  it("builds a static base path", () => {
    expect(basePath("all")).toBe("/all");
    expect(basePath("trash")).toBe("/trash");
  });

  it("builds a notebook path and encodes the id", () => {
    expect(basePath("notebook", "note book")).toBe("/notebooks/note%20book");
  });

  it("falls back to /all when a notebook id is missing", () => {
    expect(basePath("notebook", null)).toBe("/all");
  });
});

describe("notePath", () => {
  it("builds new and existing note paths", () => {
    expect(notePath({ base: "all", isNew: true })).toBe("/all/note/new");
    expect(notePath({ base: "all", noteId: "note 1" })).toBe(
      "/all/note/note%201",
    );
  });

  it("includes the notebook base", () => {
    expect(
      notePath({ base: "notebook", notebookId: "nb1", noteId: "n1" }),
    ).toBe("/notebooks/nb1/note/n1");
  });
});

describe("withTags / getTags", () => {
  it("returns the path untouched when there are no tags", () => {
    expect(withTags("/all", [])).toBe("/all");
  });

  it("repeats the tag parameter", () => {
    expect(withTags("/all", ["work", "personal"])).toBe(
      "/all?tag=work&tag=personal",
    );
  });

  it("appends to an existing query string", () => {
    expect(withTags("/all?x=1", ["work"])).toBe("/all?x=1&tag=work");
  });

  it("trims, drops empties, and de-duplicates case-insensitively", () => {
    const params = new URLSearchParams("tag=Work&tag=work&tag=+&tag=personal");
    expect(getTags(params)).toEqual(["Work", "personal"]);
  });
});

describe("getNoteParam", () => {
  it("reads an existing note id", () => {
    expect(getNoteParam("/all/note/n1")).toEqual({
      noteId: "n1",
      isNew: false,
    });
  });

  it("treats /note/new as a draft", () => {
    expect(getNoteParam("/notebooks/nb1/note/new")).toEqual({
      noteId: null,
      isNew: true,
    });
  });

  it("decodes note ids", () => {
    expect(getNoteParam("/all/note/note%201")).toEqual({
      noteId: "note 1",
      isNew: false,
    });
  });

  it("returns empty values without a note segment", () => {
    expect(getNoteParam("/all/settings/data")).toEqual({
      noteId: null,
      isNew: false,
    });
  });
});

describe("overlay path helpers", () => {
  it("detects overlay suffixes", () => {
    expect(isOverlayPath("/all/settings/data")).toBe(true);
    expect(isOverlayPath("/all/search")).toBe(true);
    expect(isOverlayPath("/all/shortcuts")).toBe(true);
    expect(isOverlayPath("/all/note/n1")).toBe(false);
  });

  it("strips an overlay but keeps the note", () => {
    expect(stripOverlay("/all/note/n1/settings/data")).toBe("/all/note/n1");
    expect(stripOverlay("/all/search")).toBe("/all");
  });

  it("strips the note and overlay segments", () => {
    expect(stripNote("/all/note/n1/settings/data")).toBe("/all");
    expect(stripNote("/notebooks/nb1/note/new")).toBe("/notebooks/nb1");
  });

  it("appends or replaces an overlay", () => {
    expect(appendOverlay("/all/note/n1", { kind: "search" })).toBe(
      "/all/note/n1/search",
    );
    expect(
      appendOverlay("/all/search", { kind: "settings", section: "data" }),
    ).toBe("/all/settings/data");
  });

  it("appends or replaces the note segment", () => {
    expect(withNote("/all/note/old", "new")).toBe("/all/note/new");
    expect(withNote("/all/settings/data", "n1")).toBe("/all/note/n1");
  });

  it("appends a search string", () => {
    expect(withSearch("/all", "")).toBe("/all");
    expect(withSearch("/all", "?tag=work")).toBe("/all?tag=work");
    expect(withSearch("/all", "tag=work")).toBe("/all?tag=work");
  });
});

describe("pathBase", () => {
  it("reads static bases", () => {
    expect(pathBase("/pinned")).toEqual({ base: "pinned", notebookId: null });
    expect(pathBase("/all/note/n1")).toEqual({
      base: "all",
      notebookId: null,
    });
  });

  it("reads notebook bases and decodes the id", () => {
    expect(pathBase("/notebooks/note%20book/note/n1")).toEqual({
      base: "notebook",
      notebookId: "note book",
    });
  });

  it("falls back to /all for unknown paths", () => {
    expect(pathBase("/nope")).toEqual({ base: "all", notebookId: null });
  });
});

describe("view mapping", () => {
  it("maps notebook bases to the notes view and back", () => {
    expect(toMainView("notebook")).toBe("notes");
    expect(toBaseView("notes")).toBe("notebook");
    expect(toMainView("trash")).toBe("trash");
  });
});
