import { describe, expect, it } from "vitest";
import {
  BackupParseError,
  parseBackupFile,
  type BackupIssue,
} from "@/shared/lib/import";

const backupFile = (overrides: Record<string, unknown> = {}) => ({
  app: "notekeeper",
  schemaVersion: 1,
  exportedAt: "2024-01-01T00:00:00.000Z",
  notebooks: [],
  tags: [],
  ...overrides,
});

const parseError = (text: string): BackupParseError => {
  try {
    parseBackupFile(text);
  } catch (error) {
    if (error instanceof BackupParseError) return error;
    throw error;
  }
  throw new Error("expected parseBackupFile to throw");
};

describe("parseBackupFile", () => {
  it("imports notebooks and notes, regenerating every id", () => {
    const { notebooks, tags } = parseBackupFile(
      JSON.stringify(
        backupFile({
          notebooks: [
            {
              id: "nb1",
              name: "Work",
              pinned: true,
              notes: [
                {
                  id: "n1",
                  title: "Hello",
                  text: "body",
                  tags: ["work"],
                  postedOn: 1000,
                  updatedOn: 2000,
                  pinned: true,
                  favorite: false,
                  archivedAt: 3000,
                },
              ],
            },
          ],
          tags: ["work"],
        }),
      ),
    );

    expect(notebooks).toHaveLength(1);
    const [notebook] = notebooks;
    expect(notebook.name).toBe("Work");
    expect(notebook.pinned).toBe(true);
    expect(notebook.id).not.toBe("nb1");

    expect(notebook.notes).toHaveLength(1);
    const [note] = notebook.notes;
    expect(note.id).not.toBe("n1");
    expect(note.notebookId).toBe(notebook.id);
    expect(note).toMatchObject({
      title: "Hello",
      text: "body",
      tags: ["work"],
      postedOn: 1000,
      updatedOn: 2000,
      pinned: true,
      favorite: false,
      archivedAt: 3000,
      deletedAt: null,
    });
    expect(tags).toEqual(["work"]);
  });

  it("rejects malformed JSON", () => {
    expect(() => parseBackupFile("{ not json")).toThrow(BackupParseError);
  });

  it("rejects files that are not Notekeeper backups", () => {
    expect(() => parseBackupFile(JSON.stringify(["a"]))).toThrow(
      BackupParseError,
    );
    expect(() => parseBackupFile(JSON.stringify({ hello: "world" }))).toThrow(
      BackupParseError,
    );
    expect(() =>
      parseBackupFile(JSON.stringify(backupFile({ app: "other" }))),
    ).toThrow(BackupParseError);
    expect(() =>
      parseBackupFile(JSON.stringify(backupFile({ notebooks: undefined }))),
    ).toThrow(BackupParseError);
  });

  it("backfills defaults, normalizes tags, and names blanks Untitled", () => {
    const { notebooks, tags } = parseBackupFile(
      JSON.stringify(
        backupFile({
          notebooks: [
            {
              id: "nb",
              name: "   ",
              notes: [
                {
                  id: "n",
                  title: "T",
                  text: undefined,
                  tags: ["#Work", "work", "home"],
                },
              ],
            },
          ],
          tags: ["Work", "Zeta"],
        }),
      ),
    );

    const [notebook] = notebooks;
    expect(notebook.name).toBe("Untitled");
    expect(notebook.pinned).toBe(false);

    const [note] = notebook.notes;
    expect(note.text).toBe("");
    expect(note.tags).toEqual(["Work", "home"]);
    expect(note.favorite).toBe(false);
    expect(note.archivedAt).toBeNull();
    expect(note.updatedOn).toBe(note.postedOn);
    expect(tags).toEqual(["home", "Work", "Zeta"]);
  });

  it("rejects values with the wrong type instead of coercing them", () => {
    const error = parseError(
      JSON.stringify(
        backupFile({
          notebooks: [{ name: "Work", notes: [{ title: 42 }] }],
        }),
      ),
    );

    expect(error.issues[0]?.path).toBe("notebooks.0.notes.0.title");
    expect(error.message).toContain("notebooks.0.notes.0.title");
  });

  it("rejects non-string tags", () => {
    const error = parseError(
      JSON.stringify(
        backupFile({
          notebooks: [
            {
              name: "Work",
              notes: [{ title: "T", tags: ["work", 42] }],
            },
          ],
        }),
      ),
    );

    expect(error.issues[0]?.path).toBe("notebooks.0.notes.0.tags.1");
  });

  it("rejects a note without a title", () => {
    const issues: BackupIssue[] = parseError(
      JSON.stringify(
        backupFile({
          notebooks: [{ name: "Work", notes: [{ text: "body" }] }],
        }),
      ),
    ).issues;

    expect(issues[0]?.path).toBe("notebooks.0.notes.0.title");
  });

  it("accepts an empty but valid backup", () => {
    expect(parseBackupFile(JSON.stringify(backupFile()))).toEqual({
      notebooks: [],
      tags: [],
    });
  });
});
