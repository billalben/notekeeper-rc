import { describe, expect, it } from "vitest";
import { makeNote, makeNotebook } from "@tests/factories";
import { reconcileNotebooks } from "@/shared/stores/notes/reconcile";

describe("reconcileNotebooks", () => {
  it("keeps a locally newer note and a remotely newer note", () => {
    const local = [
      makeNotebook({
        id: "nb",
        notes: [
          makeNote({ id: "a", title: "Local A", updatedOn: 20 }),
          makeNote({ id: "b", title: "Local B", updatedOn: 10 }),
        ],
      }),
    ];
    const remote = [
      makeNotebook({
        id: "nb",
        notes: [
          makeNote({ id: "a", title: "Remote A", updatedOn: 10 }),
          makeNote({ id: "b", title: "Remote B", updatedOn: 20 }),
        ],
      }),
    ];

    const result = reconcileNotebooks(local, remote);

    expect(result.notebooks[0].notes.map((note) => note.title)).toEqual([
      "Local A",
      "Remote B",
    ]);
    expect(result.localWinningNotes.map((note) => note.id)).toEqual(["a"]);
  });

  it("gives ties to the remote snapshot", () => {
    const local = [
      makeNotebook({
        id: "nb",
        notes: [makeNote({ id: "a", title: "Local", updatedOn: 10 })],
      }),
    ];
    const remote = [
      makeNotebook({
        id: "nb",
        notes: [makeNote({ id: "a", title: "Remote", updatedOn: 10 })],
      }),
    ];

    const result = reconcileNotebooks(local, remote);

    expect(result.notebooks[0].notes[0].title).toBe("Remote");
    expect(result.localWinningNotes).toEqual([]);
  });

  it("keeps notebook-level changes from the remote snapshot", () => {
    const local = [
      makeNotebook({
        id: "nb",
        name: "Local name",
        deletedAt: null,
        notes: [makeNote({ id: "a", title: "Local", updatedOn: 20 })],
      }),
    ];
    const remote = [
      makeNotebook({
        id: "nb",
        name: "Remote name",
        deletedAt: 5,
        notes: [makeNote({ id: "a", title: "Remote", updatedOn: 10 })],
      }),
    ];

    const result = reconcileNotebooks(local, remote);

    expect(result.notebooks[0]).toMatchObject({
      name: "Remote name",
      deletedAt: 5,
    });
    expect(result.notebooks[0].notes[0].title).toBe("Local");
  });

  it("does not resurrect locally-only notes", () => {
    const local = [
      makeNotebook({
        id: "nb",
        notes: [
          makeNote({ id: "a", updatedOn: 20 }),
          makeNote({ id: "local-only", updatedOn: 30 }),
        ],
      }),
    ];
    const remote = [
      makeNotebook({
        id: "nb",
        notes: [makeNote({ id: "a", updatedOn: 10 })],
      }),
    ];

    const result = reconcileNotebooks(local, remote);

    expect(result.notebooks[0].notes.map((note) => note.id)).toEqual(["a"]);
  });

  it("adopts remote-only notebooks and notes", () => {
    const remote = [
      makeNotebook({
        id: "nb",
        notes: [makeNote({ id: "new", title: "New", updatedOn: 10 })],
      }),
    ];

    const result = reconcileNotebooks([], remote);

    expect(result.notebooks).toEqual(remote);
    expect(result.localWinningNotes).toEqual([]);
  });
});
