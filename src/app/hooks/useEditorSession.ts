import { useCallback, useMemo, useRef } from "react";
import { useBeforeUnload, useBlocker } from "react-router";
import { useWorkspaceNavigation } from "@/shared/hooks/useWorkspaceNavigation";
import { getNoteParam } from "@/shared/lib/workspacePaths";
import { useSettingsStore } from "@/shared/stores/useSettingsStore";
import type { MainView, WorkspaceRoute } from "@/shared/types/route";
import type { Note, Notebook } from "@/shared/types";

const findNoteById = (
  notebooks: Notebook[],
  id: string | null,
): Note | null => {
  if (!id) return null;
  for (const notebook of notebooks) {
    const note = notebook.notes.find((item) => item.id === id);
    if (note) return note;
  }
  return null;
};

interface UseEditorSessionInput {
  notebooks: Notebook[];
  visibleNotebookCount: number;
  isWide: boolean;
  view: MainView;
  route: WorkspaceRoute;
}

/**
 * Derives note selection and the modal-vs-split presentation from the route,
 * and owns the unsaved-changes guard used when switching or closing notes.
 */
export const useEditorSession = ({
  notebooks,
  visibleNotebookCount,
  isWide,
  view,
  route,
}: UseEditorSessionInput) => {
  const presentation = useSettingsStore((state) => state.editor.presentation);
  const autosave = useSettingsStore((state) => state.editor.autosave);

  const { openNote, openNewNote, closeNote } = useWorkspaceNavigation();

  const editorDirtyRef = useRef(false);
  const skipBlockRef = useRef(false);

  const allowNextNavigation = useCallback(() => {
    skipBlockRef.current = true;
  }, []);

  const blocker = useBlocker(({ currentLocation, nextLocation }) => {
    if (skipBlockRef.current) {
      skipBlockRef.current = false;
      return false;
    }
    if (autosave || !editorDirtyRef.current) return false;

    const current = getNoteParam(currentLocation.pathname);
    const next = getNoteParam(nextLocation.pathname);
    return current.noteId !== next.noteId || current.isNew !== next.isNew;
  });

  useBeforeUnload(
    useCallback(
      (event) => {
        if (!autosave && editorDirtyRef.current) {
          event.preventDefault();
          event.returnValue = "";
        }
      },
      [autosave],
    ),
  );

  const selectedNote = useMemo(
    () => findNoteById(notebooks, route.noteId),
    [notebooks, route.noteId],
  );

  const activeSplitNote =
    selectedNote &&
    selectedNote.deletedAt === null &&
    selectedNote.archivedAt === null
      ? selectedNote
      : null;

  const isNoteView = view !== "stats" && view !== "trash" && view !== "archive";
  const isSplitEnabled = presentation === "split" && isWide && isNoteView;
  const isCreatingNote = route.isNewNote;
  const showSplitPane =
    isSplitEnabled && (isCreatingNote || activeSplitNote !== null);
  const showNoteModal =
    !isSplitEnabled && (isCreatingNote || activeSplitNote !== null);

  const selectNone = useCallback(() => {
    if (route.noteId || route.isNewNote) closeNote();
  }, [closeNote, route.isNewNote, route.noteId]);

  const openCreateNote = useCallback(() => {
    if (visibleNotebookCount === 0) return;
    openNewNote();
  }, [visibleNotebookCount, openNewNote]);

  const openEditNote = useCallback(
    (note: Note) => {
      openNote(note.id);
    },
    [openNote],
  );

  const handleEditorDirtyChange = useCallback((dirty: boolean) => {
    editorDirtyRef.current = dirty;
  }, []);

  const handleSelectNote = useCallback(
    (note: Note) => {
      if (!isCreatingNote && note.id === route.noteId) return;
      openNote(note.id);
    },
    [isCreatingNote, route.noteId, openNote],
  );

  const handleListOpen = useCallback(
    (note: Note) => {
      if (isSplitEnabled) {
        handleSelectNote(note);
        return;
      }
      openEditNote(note);
    },
    [isSplitEnabled, handleSelectNote, openEditNote],
  );

  const confirmBlockedNavigation = useCallback(() => {
    if (blocker.state === "blocked") blocker.proceed();
  }, [blocker]);

  const cancelBlockedNavigation = useCallback(() => {
    if (blocker.state === "blocked") blocker.reset();
  }, [blocker]);

  return {
    selectedNote,
    editorNote: isSplitEnabled ? null : activeSplitNote,
    activeSplitNote,
    isSplitEnabled,
    showSplitPane,
    showNoteModal,
    isCreatingNote,
    selectNone,
    openCreateNote,
    openEditNote,
    handleSelectNote,
    handleListOpen,
    handleEditorDirtyChange,
    editorDirtyRef,
    blocker,
    allowNextNavigation,
    confirmBlockedNavigation,
    cancelBlockedNavigation,
  };
};
