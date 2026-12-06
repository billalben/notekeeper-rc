import { describe, expect, it } from "vitest";
import { makeNote, makeNotebook } from "@tests/factories";
import { findNote, mapNotebook, mapNotes } from "@/shared/stores/notes/updates";

const tree = () => [
  makeNotebook({
    id: "work",
    notes: [makeNote({ id: "a" }), makeNote({ id: "b" })],
  }),
  makeNotebook({ id: "home", notes: [makeNote({ id: "c" })] }),
  makeNotebook({
    id: "trashed",
    deletedAt: 1,
    notes: [makeNote({ id: "d" })],
  }),
];

describe("findNote", () => {
  it("finds a note in any notebook, including trashed ones", () => {
    const notebooks = tree();
    expect(findNote(notebooks, "c")?.id).toBe("c");
    expect(findNote(notebooks, "d")?.id).toBe("d");
    expect(findNote(notebooks, "missing")).toBeUndefined();
  });
});

describe("mapNotebook", () => {
  it("updates only the matching notebook and keeps the others", () => {
    const notebooks = tree();
    const next = mapNotebook(notebooks, "home", (notebook) => ({
      ...notebook,
      name: "Renamed",
    }));

    expect(next).not.toBe(notebooks);
    expect(next[1].name).toBe("Renamed");
    expect(next[0]).toBe(notebooks[0]);
    expect(next[2]).toBe(notebooks[2]);
  });

  it("returns the original array when nothing changes", () => {
    const notebooks = tree();
    expect(mapNotebook(notebooks, "home", (notebook) => notebook)).toBe(
      notebooks,
    );
    expect(
      mapNotebook(notebooks, "missing", (notebook) => ({ ...notebook })),
    ).toBe(notebooks);
  });
});

describe("mapNotes", () => {
  it("updates matching notes and only rebuilds notebooks that changed", () => {
    const notebooks = tree();
    const next = mapNotes(notebooks, (note) =>
      note.id === "b" ? { ...note, pinned: true } : note,
    );

    expect(next[0].notes[1].pinned).toBe(true);
    expect(next[0].notes[0]).toBe(notebooks[0].notes[0]);
    expect(next[1]).toBe(notebooks[1]);
    expect(next[2]).toBe(notebooks[2]);
  });

  it("skips notebooks rejected by the filter", () => {
    const notebooks = tree();
    const next = mapNotes(
      notebooks,
      (note) => ({ ...note, pinned: true }),
      (notebook) => notebook.deletedAt === null,
    );

    expect(next[0].notes.every((note) => note.pinned)).toBe(true);
    expect(next[1].notes[0].pinned).toBe(true);
    expect(next[2]).toBe(notebooks[2]);
  });

  it("returns the original array when nothing changes", () => {
    const notebooks = tree();
    expect(mapNotes(notebooks, (note) => note)).toBe(notebooks);
  });
});
