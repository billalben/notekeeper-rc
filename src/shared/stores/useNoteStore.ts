import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import type { Note, NoteRevision, Notebook } from "@/shared/types";
import {
  hasTag,
  mergeTags,
  normalizeTag,
  removeTag,
  sortTags,
  collectTags,
} from "@/shared/lib/tags";
import { generateID } from "@/shared/lib/id";
import { MAX_NOTEBOOK_NAME_LENGTH } from "@/shared/lib/constants";
import { moveWithinGroup, type MoveDirection } from "@/shared/lib/notes";
import type { ImportedBackup } from "@/shared/lib/import";
import {
  appendRevision,
  normalizeRevisions,
  pruneRevisions,
  removeRevisions,
  type RevisionMap,
} from "./notes/history";
import {
  STORAGE_KEY,
  STORAGE_VERSION,
  hasExpiredItems,
  migrateLegacyStorage,
  removeExpired,
  withDefaults,
} from "./notes/persistence";
import { reconcileNotebooks } from "./notes/reconcile";
import { createLocalStorage, isQuotaExceededError } from "./persistStorage";
import { toast } from "./useToastStore";

const STORAGE_ERROR_COOLDOWN = 10_000;
let lastStorageErrorAt = 0;

const handleStorageError = (error: unknown) => {
  const now = Date.now();
  if (now - lastStorageErrorAt < STORAGE_ERROR_COOLDOWN) return;
  lastStorageErrorAt = now;

  if (isQuotaExceededError(error)) {
    toast.error("Browser storage is full", {
      description:
        "Free up space or export a backup. Recent changes may not be saved.",
    });
    return;
  }

  toast.error("Couldn't save your changes", {
    description: "This browser blocked local storage. Check your settings.",
  });
};

type NoteInput = Pick<Note, "title" | "text"> & {
  tags?: string[];
  favorite?: boolean;
};

interface NoteStore {
  notebooks: Notebook[];
  tags: string[];
  activeNotebookId: string | null;
  revisions: RevisionMap;
  createTag: (tag: string) => void;
  deleteTag: (tag: string) => void;
  addNotebook: (name: string) => Notebook;
  renameNotebook: (notebookId: string, name: string) => void;
  toggleNotebookPin: (notebookId: string) => void;
  moveNotebook: (notebookId: string, direction: MoveDirection) => void;
  deleteNotebook: (notebookId: string) => void;
  restoreNotebook: (notebookId: string) => void;
  permanentlyDeleteNotebook: (notebookId: string) => void;
  setActiveNotebook: (notebookId: string | null) => void;
  addNote: (notebookId: string, data: NoteInput) => Note | undefined;
  updateNote: (noteId: string, data: NoteInput) => void;
  archiveNote: (noteId: string) => void;
  unarchiveNote: (noteId: string) => void;
  archiveNotes: (noteIds: string[]) => void;
  unarchiveNotes: (noteIds: string[]) => void;
  toggleNotePin: (notebookId: string, noteId: string) => void;
  toggleNoteFavorite: (notebookId: string, noteId: string) => void;
  setNoteFavorite: (noteId: string, favorite: boolean) => void;
  moveNote: (
    notebookId: string,
    noteId: string,
    direction: MoveDirection,
  ) => void;
  moveNoteToNotebook: (
    sourceNotebookId: string,
    noteId: string,
    targetNotebookId: string,
    targetIndex?: number,
  ) => void;
  deleteNote: (notebookId: string, noteId: string) => void;
  restoreNote: (noteId: string) => void;
  permanentlyDeleteNote: (notebookId: string, noteId: string) => void;
  emptyTrash: () => void;
  purgeExpiredTrash: (retentionMs: number | null) => void;
  deleteAllNotes: () => void;
  deleteAllNotebooks: () => void;
  deleteAllData: () => void;
  importData: (payload: ImportedBackup) => { notebooks: number; notes: number };
}

migrateLegacyStorage();

export const useNoteStore = create<NoteStore>()(
  persist(
    (set, get) => ({
      notebooks: [],
      tags: [],
      activeNotebookId: null,
      revisions: {},

      createTag: (raw) => {
        const tag = normalizeTag(raw);
        if (!tag) return;
        set((state) =>
          hasTag(state.tags, tag)
            ? state
            : { tags: sortTags([...state.tags, tag]) },
        );
      },

      deleteTag: (tag) => {
        set((state) => ({
          tags: state.tags.filter(
            (item) => item.toLowerCase() !== tag.toLowerCase(),
          ),
          notebooks: state.notebooks.map((notebook) => ({
            ...notebook,
            notes: notebook.notes.map((note) =>
              hasTag(note.tags, tag)
                ? { ...note, tags: removeTag(note.tags, tag) }
                : note,
            ),
          })),
        }));
      },

      addNotebook: (name) => {
        const notebook: Notebook = {
          id: generateID(),
          name: (name || "Untitled").slice(0, MAX_NOTEBOOK_NAME_LENGTH),
          notes: [],
          deletedAt: null,
          pinned: false,
        };

        set((state) => ({
          notebooks: [...state.notebooks, notebook],
          activeNotebookId: notebook.id,
        }));

        return notebook;
      },

      renameNotebook: (notebookId, name) => {
        const nextName = name.slice(0, MAX_NOTEBOOK_NAME_LENGTH);
        set((state) => ({
          notebooks: state.notebooks.map((notebook) =>
            notebook.id === notebookId
              ? { ...notebook, name: nextName }
              : notebook,
          ),
        }));
      },

      toggleNotebookPin: (notebookId) => {
        set((state) => ({
          notebooks: state.notebooks.map((notebook) =>
            notebook.id === notebookId
              ? { ...notebook, pinned: !notebook.pinned }
              : notebook,
          ),
        }));
      },

      moveNotebook: (notebookId, direction) => {
        set((state) => ({
          notebooks: moveWithinGroup(state.notebooks, notebookId, direction),
        }));
      },

      deleteNotebook: (notebookId) => {
        const now = new Date().getTime();
        set((state) => {
          const visible = state.notebooks.filter(
            (notebook) => notebook.deletedAt === null,
          );
          const notebooks = state.notebooks.map((notebook) =>
            notebook.id === notebookId
              ? { ...notebook, deletedAt: now }
              : notebook,
          );

          let nextActiveId = state.activeNotebookId;
          if (state.activeNotebookId === notebookId) {
            const index = visible.findIndex(
              (notebook) => notebook.id === notebookId,
            );
            const neighbour = visible[index + 1] ?? visible[index - 1] ?? null;
            nextActiveId = neighbour?.id ?? null;
          }

          return { notebooks, activeNotebookId: nextActiveId };
        });
      },

      restoreNotebook: (notebookId) => {
        set((state) => ({
          notebooks: state.notebooks.map((notebook) =>
            notebook.id === notebookId
              ? { ...notebook, deletedAt: null }
              : notebook,
          ),
        }));
      },

      permanentlyDeleteNotebook: (notebookId) => {
        set((state) => {
          const notebooks = state.notebooks.filter(
            (notebook) => notebook.id !== notebookId,
          );
          const activeNotebookId =
            state.activeNotebookId === notebookId
              ? (notebooks[0]?.id ?? null)
              : state.activeNotebookId;
          return {
            notebooks,
            activeNotebookId,
            revisions: pruneRevisions(state.revisions, notebooks),
          };
        });
      },

      setActiveNotebook: (notebookId) => set({ activeNotebookId: notebookId }),

      addNote: (notebookId, data) => {
        const now = new Date().getTime();
        const note: Note = {
          id: generateID(),
          notebookId,
          title: data.title,
          text: data.text,
          tags: data.tags ?? [],
          postedOn: now,
          updatedOn: now,
          deletedAt: null,
          archivedAt: null,
          pinned: false,
          favorite: data.favorite ?? false,
        };

        set((state) => ({
          tags: sortTags(mergeTags(state.tags, note.tags)),
          notebooks: state.notebooks.map((notebook) =>
            notebook.id === notebookId
              ? { ...notebook, notes: [note, ...notebook.notes] }
              : notebook,
          ),
        }));

        return note;
      },

      updateNote: (noteId, data) => {
        const target = get()
          .notebooks.flatMap((notebook) => notebook.notes)
          .find((note) => note.id === noteId);
        if (!target || target.archivedAt !== null) return;

        const nextTags = data.tags ?? target.tags;
        const isUnchanged =
          target.title === data.title &&
          target.text === data.text &&
          target.tags.length === nextTags.length &&
          target.tags.every((tag, index) => tag === nextTags[index]);

        // Autosave can fire for a draft whose content is already persisted
        // (for example after moving a note or changing favorite). Skipping the
        // write keeps `updatedOn` and the edit statistics accurate.
        if (isUnchanged) return;

        const now = Date.now();

        set((state) => ({
          revisions: appendRevision(state.revisions, target, now),
          tags: data.tags
            ? sortTags(mergeTags(state.tags, data.tags))
            : state.tags,
          notebooks: state.notebooks.map((notebook) => ({
            ...notebook,
            notes: notebook.notes.map((note) =>
              note.id === noteId ? { ...note, ...data, updatedOn: now } : note,
            ),
          })),
        }));
      },

      archiveNote: (noteId) => get().archiveNotes([noteId]),

      unarchiveNote: (noteId) => get().unarchiveNotes([noteId]),

      archiveNotes: (noteIds) => {
        const ids = new Set(noteIds);
        if (ids.size === 0) return;
        const now = Date.now();

        set((state) => ({
          notebooks: state.notebooks.map((notebook) =>
            notebook.deletedAt !== null
              ? notebook
              : {
                  ...notebook,
                  notes: notebook.notes.map((note) =>
                    ids.has(note.id) &&
                    note.deletedAt === null &&
                    note.archivedAt === null
                      ? { ...note, archivedAt: now }
                      : note,
                  ),
                },
          ),
        }));
      },

      unarchiveNotes: (noteIds) => {
        const ids = new Set(noteIds);
        if (ids.size === 0) return;

        set((state) => ({
          notebooks: state.notebooks.map((notebook) =>
            notebook.deletedAt !== null
              ? notebook
              : {
                  ...notebook,
                  notes: notebook.notes.map((note) =>
                    ids.has(note.id) &&
                    note.deletedAt === null &&
                    note.archivedAt !== null
                      ? { ...note, archivedAt: null }
                      : note,
                  ),
                },
          ),
        }));
      },

      toggleNotePin: (notebookId, noteId) => {
        set((state) => ({
          notebooks: state.notebooks.map((notebook) =>
            notebook.id === notebookId
              ? {
                  ...notebook,
                  notes: notebook.notes.map((note) =>
                    note.id === noteId && note.archivedAt === null
                      ? { ...note, pinned: !note.pinned }
                      : note,
                  ),
                }
              : notebook,
          ),
        }));
      },

      toggleNoteFavorite: (notebookId, noteId) => {
        set((state) => ({
          notebooks: state.notebooks.map((notebook) =>
            notebook.id === notebookId
              ? {
                  ...notebook,
                  notes: notebook.notes.map((note) =>
                    note.id === noteId && note.archivedAt === null
                      ? { ...note, favorite: !note.favorite }
                      : note,
                  ),
                }
              : notebook,
          ),
        }));
      },

      setNoteFavorite: (noteId, favorite) => {
        set((state) => ({
          notebooks: state.notebooks.map((notebook) => ({
            ...notebook,
            notes: notebook.notes.map((note) =>
              note.id === noteId && note.archivedAt === null
                ? { ...note, favorite }
                : note,
            ),
          })),
        }));
      },

      moveNote: (notebookId, noteId, direction) => {
        const note = get()
          .notebooks.find((notebook) => notebook.id === notebookId)
          ?.notes.find((item) => item.id === noteId);
        if (!note || note.archivedAt !== null) return;

        set((state) => ({
          notebooks: state.notebooks.map((notebook) =>
            notebook.id === notebookId
              ? {
                  ...notebook,
                  notes: moveWithinGroup(notebook.notes, noteId, direction),
                }
              : notebook,
          ),
        }));
      },

      moveNoteToNotebook: (
        sourceNotebookId,
        noteId,
        targetNotebookId,
        targetIndex,
      ) => {
        if (sourceNotebookId === targetNotebookId) return;
        set((state) => {
          const source = state.notebooks.find(
            (notebook) => notebook.id === sourceNotebookId,
          );
          const target = state.notebooks.find(
            (notebook) => notebook.id === targetNotebookId,
          );
          if (!source || !target || target.deletedAt !== null) return state;

          const note = source.notes.find((item) => item.id === noteId);
          if (!note || note.archivedAt !== null) return state;

          const movedNote: Note = {
            ...note,
            notebookId: targetNotebookId,
          };

          return {
            notebooks: state.notebooks.map((notebook) => {
              if (notebook.id === sourceNotebookId) {
                return {
                  ...notebook,
                  notes: notebook.notes.filter((item) => item.id !== noteId),
                };
              }
              if (notebook.id === targetNotebookId) {
                const notes = [...notebook.notes];
                const index =
                  targetIndex === undefined
                    ? 0
                    : Math.max(0, Math.min(targetIndex, notes.length));
                notes.splice(index, 0, movedNote);
                return { ...notebook, notes };
              }
              return notebook;
            }),
          };
        });
      },

      deleteNote: (notebookId, noteId) => {
        const now = new Date().getTime();
        set((state) => ({
          notebooks: state.notebooks.map((notebook) =>
            notebook.id === notebookId
              ? {
                  ...notebook,
                  notes: notebook.notes.map((note) =>
                    note.id === noteId ? { ...note, deletedAt: now } : note,
                  ),
                }
              : notebook,
          ),
        }));
      },

      restoreNote: (noteId) => {
        set((state) => ({
          notebooks: state.notebooks.map((notebook) => ({
            ...notebook,
            notes: notebook.notes.map((note) =>
              note.id === noteId ? { ...note, deletedAt: null } : note,
            ),
          })),
        }));
      },

      permanentlyDeleteNote: (notebookId, noteId) => {
        set((state) => ({
          notebooks: state.notebooks.map((notebook) =>
            notebook.id === notebookId
              ? {
                  ...notebook,
                  notes: notebook.notes.filter((note) => note.id !== noteId),
                }
              : notebook,
          ),
          revisions: removeRevisions(state.revisions, [noteId]),
        }));
      },

      emptyTrash: () => {
        set((state) => {
          const next = removeExpired(state, null);
          return {
            ...next,
            revisions: pruneRevisions(state.revisions, next.notebooks),
          };
        });
      },

      purgeExpiredTrash: (retentionMs) => {
        if (retentionMs === null) return;

        const cutoff = Date.now() - retentionMs;
        if (!hasExpiredItems(get(), cutoff)) return;

        set((state) => {
          const next = removeExpired(state, cutoff);
          return {
            ...next,
            revisions: pruneRevisions(state.revisions, next.notebooks),
          };
        });
      },

      deleteAllNotes: () => {
        set((state) => ({
          notebooks: state.notebooks.map((notebook) => ({
            ...notebook,
            notes: [],
          })),
          revisions: {},
        }));
      },

      deleteAllNotebooks: () =>
        set({ notebooks: [], activeNotebookId: null, revisions: {} }),
      deleteAllData: () =>
        set({ notebooks: [], tags: [], activeNotebookId: null, revisions: {} }),

      importData: (payload) => {
        const imported = payload.notebooks;
        set((state) => ({
          notebooks: [...state.notebooks, ...imported],
          tags: sortTags(mergeTags(state.tags, payload.tags)),
          activeNotebookId: state.activeNotebookId ?? imported[0]?.id ?? null,
        }));

        return {
          notebooks: imported.length,
          notes: imported.reduce(
            (total, notebook) => total + notebook.notes.length,
            0,
          ),
        };
      },
    }),
    {
      name: STORAGE_KEY,
      version: STORAGE_VERSION,
      storage: createJSONStorage(() => createLocalStorage(handleStorageError)),
      migrate: (persistedState) => {
        const state = persistedState as {
          notebooks?: Notebook[];
          tags?: string[];
          activeNotebookId?: string | null;
          revisions?: unknown;
        };
        const notebooks = withDefaults(state.notebooks ?? []);

        return {
          notebooks,
          tags: Array.isArray(state.tags)
            ? sortTags(state.tags)
            : collectTags(notebooks),
          activeNotebookId: state.activeNotebookId ?? null,
          revisions: normalizeRevisions(state.revisions),
        };
      },
      merge: (persistedState, currentState) => {
        const persisted = persistedState as
          | {
              notebooks?: Notebook[];
              tags?: string[];
              activeNotebookId?: string | null;
              revisions?: Record<string, NoteRevision[]>;
            }
          | undefined;
        const merged = { ...currentState, ...persisted };
        const persistedNotebooks = Array.isArray(merged.notebooks)
          ? merged.notebooks
          : currentState.notebooks;
        const { notebooks: mergedNotebooks, localWinningNotes } =
          reconcileNotebooks(currentState.notebooks, persistedNotebooks);
        merged.notebooks = mergedNotebooks;
        merged.tags = sortTags(
          mergeTags(
            Array.isArray(merged.tags) ? merged.tags : currentState.tags,
            localWinningNotes.flatMap((note) => note.tags),
          ),
        );

        // External rehydration should not pull the user into another tab's
        // notebook. Keep the local selection while it is still valid.
        const localActive = currentState.activeNotebookId;
        if (
          localActive &&
          mergedNotebooks.some(
            (notebook) =>
              notebook.id === localActive && notebook.deletedAt === null,
          )
        ) {
          merged.activeNotebookId = localActive;
        }

        return merged;
      },
      partialize: (state) => ({
        notebooks: state.notebooks,
        tags: state.tags,
        activeNotebookId: state.activeNotebookId,
        revisions: state.revisions,
      }),
    },
  ),
);
