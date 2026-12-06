import type { Note, Notebook } from "@/shared/types";

/**
 * Immutable update helpers for the nested `notebooks → notes` tree. Each one
 * returns the original array (and untouched notebooks/notes) when nothing
 * changed, so no-op actions don't produce new references or re-renders.
 */

/** Find a note by id in any notebook, trashed or not. */
export const findNote = (
  notebooks: Notebook[],
  noteId: string,
): Note | undefined => {
  for (const notebook of notebooks) {
    const note = notebook.notes.find((item) => item.id === noteId);
    if (note) return note;
  }
  return undefined;
};

/** Replace the notebook with `notebookId` by `update(notebook)`. */
export const mapNotebook = (
  notebooks: Notebook[],
  notebookId: string,
  update: (notebook: Notebook) => Notebook,
): Notebook[] => {
  let changed = false;
  const next = notebooks.map((notebook) => {
    if (notebook.id !== notebookId) return notebook;
    const updated = update(notebook);
    if (updated !== notebook) changed = true;
    return updated;
  });
  return changed ? next : notebooks;
};

/**
 * Run `update` on every note (optionally only in notebooks accepted by
 * `inNotebook`). Return the note itself from `update` to leave it unchanged.
 */
export const mapNotes = (
  notebooks: Notebook[],
  update: (note: Note) => Note,
  inNotebook?: (notebook: Notebook) => boolean,
): Notebook[] => {
  let changed = false;
  const next = notebooks.map((notebook) => {
    if (inNotebook && !inNotebook(notebook)) return notebook;

    let notebookChanged = false;
    const notes = notebook.notes.map((note) => {
      const updated = update(note);
      if (updated !== note) notebookChanged = true;
      return updated;
    });
    if (!notebookChanged) return notebook;

    changed = true;
    return { ...notebook, notes };
  });
  return changed ? next : notebooks;
};
