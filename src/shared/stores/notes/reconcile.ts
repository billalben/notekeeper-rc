import type { Note, Notebook } from "@/shared/types";

export interface ReconciledNotebooks {
  notebooks: Notebook[];
  /** Notes kept from the local tab because they were newer than the store. */
  localWinningNotes: Note[];
}

/**
 * Merge a remote (persisted) snapshot into the local tab's state without
 * discarding concurrent edits.
 *
 * The remote snapshot stays structural: notebook order, names, pins, trash
 * state and note membership/deletions all come from it. For a note that exists
 * on both sides, the newer `updatedOn` wins. Ties go to the remote snapshot
 * because the merge was triggered by another tab's write.
 *
 * Local-only notes and notebooks are not resurrected; there are no tombstones
 * yet, so keeping them would also resurrect permanently deleted items.
 */
export const reconcileNotebooks = (
  local: readonly Notebook[],
  remote: readonly Notebook[],
): ReconciledNotebooks => {
  const localNotebooks = new Map(
    local.map((notebook) => [notebook.id, notebook]),
  );
  const localWinningNotes: Note[] = [];

  const notebooks = remote.map((remoteNotebook) => {
    const localNotebook = localNotebooks.get(remoteNotebook.id);
    if (!localNotebook) return remoteNotebook;

    const localNotes = new Map(
      localNotebook.notes.map((note) => [note.id, note]),
    );
    const notes = remoteNotebook.notes.map((remoteNote) => {
      const localNote = localNotes.get(remoteNote.id);
      if (localNote && localNote.updatedOn > remoteNote.updatedOn) {
        localWinningNotes.push(localNote);
        return localNote;
      }
      return remoteNote;
    });

    return { ...remoteNotebook, notes };
  });

  return { notebooks, localWinningNotes };
};
