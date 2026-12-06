import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Header } from "@/app/Header";
import { useDocumentAppearance } from "@/app/hooks/useDocumentAppearance";
import { useEditorSession } from "@/app/hooks/useEditorSession";
import { useLanguage } from "@/app/hooks/useLanguage";
import { useLaunchIntent } from "@/app/hooks/useLaunchIntent";
import { useNoteActions } from "@/app/hooks/useNoteActions";
import { usePersistentStoragePrompt } from "@/app/hooks/usePersistentStoragePrompt";
import { useStorageWarning } from "@/app/hooks/useStorageWarning";
import { useTrashPurge } from "@/app/hooks/useTrashPurge";
import { MainPanel } from "@/app/MainPanel";
import { useWorkspaceRoute } from "@/app/router/useWorkspaceRoute";
import { SplitEditorPane } from "@/app/SplitEditorPane";
import { WorkspaceModals } from "@/app/WorkspaceModals";
import type { WorkspaceEditorCallbacks } from "@/app/WorkspaceNoteEditor";
import type { NoteListHandlers, NoteSaveInput } from "@/features/notes/types";
import { useSplitResize } from "@/features/notes/hooks/useSplitResize";
import { Sidebar } from "@/features/notebooks/components/Sidebar";
import { Tour } from "@/features/tour/components/Tour";
import { useActionHotkey } from "@/shared/hooks/useActionHotkey";
import { useMediaQuery } from "@/shared/hooks/useMediaQuery";
import { useWorkspaceNavigation } from "@/shared/hooks/useWorkspaceNavigation";
import { DESKTOP_QUERY, trashRetentionMs } from "@/shared/lib/constants";
import { toMainView } from "@/shared/lib/workspacePaths";
import { useNoteStore } from "@/shared/stores/useNoteStore";
import { subscribeToNoteStoreSync } from "@/shared/stores/crossTabSync";
import { useVisibleNotebooks } from "@/shared/stores/noteSelectors";
import { useSettingsStore } from "@/shared/stores/useSettingsStore";
import { useThemeStore } from "@/shared/stores/useThemeStore";
import { useUIStore } from "@/shared/stores/useUIStore";
import { ToastRegion } from "@/shared/ui/ToastRegion";
import type { Note } from "@/shared/types";

const App = () => {
  const toggleTheme = useThemeStore((state) => state.toggleTheme);

  const notebooks = useNoteStore((state) => state.notebooks);
  const storeActiveNotebookId = useNoteStore((state) => state.activeNotebookId);
  const setActiveNotebook = useNoteStore((state) => state.setActiveNotebook);

  const retentionDays = useSettingsStore((state) => state.trash.retentionDays);

  const startAddingNotebook = useUIStore((state) => state.startAddingNotebook);
  const isTourOpen = useUIStore((state) => state.isTourOpen);
  const clearNewNoteSeed = useUIStore((state) => state.clearNewNoteSeed);

  const route = useWorkspaceRoute();
  const view = toMainView(route.base);
  const navigation = useWorkspaceNavigation();
  const { openNoteInNotebook, replaceWithNote, openSearch, openShortcuts } =
    navigation;

  const [sidebarOpen, setSidebarOpen] = useState(false);

  const openSidebar = useCallback(() => setSidebarOpen(true), []);
  const closeSidebar = useCallback(() => setSidebarOpen(false), []);

  useDocumentAppearance();
  useLanguage();
  useTrashPurge(trashRetentionMs(retentionDays));
  useStorageWarning();
  usePersistentStoragePrompt();

  useEffect(() => subscribeToNoteStoreSync(), []);

  const visibleNotebooks = useVisibleNotebooks();

  useEffect(() => {
    if (visibleNotebooks.length === 0) {
      if (storeActiveNotebookId !== null) setActiveNotebook(null);
      return;
    }
    if (
      !storeActiveNotebookId ||
      !visibleNotebooks.some(
        (notebook) => notebook.id === storeActiveNotebookId,
      )
    ) {
      setActiveNotebook(visibleNotebooks[0].id);
    }
  }, [visibleNotebooks, storeActiveNotebookId, setActiveNotebook]);

  // The notebook in the URL is the source of truth; remember it as the default
  // for drafts opened from other views.
  useEffect(() => {
    if (
      route.base === "notebook" &&
      route.notebookId &&
      visibleNotebooks.some((notebook) => notebook.id === route.notebookId)
    ) {
      setActiveNotebook(route.notebookId);
    }
  }, [route.base, route.notebookId, visibleNotebooks, setActiveNotebook]);

  const wasDraftRef = useRef(false);
  useEffect(() => {
    if (route.isNewNote) {
      wasDraftRef.current = true;
      return;
    }
    if (wasDraftRef.current) {
      wasDraftRef.current = false;
      clearNewNoteSeed();
    }
  }, [route.isNewNote, clearNewNoteSeed]);

  const isWide = useMediaQuery(DESKTOP_QUERY);
  useLaunchIntent();

  const session = useEditorSession({
    notebooks,
    visibleNotebookCount: visibleNotebooks.length,
    isWide,
    view,
    route,
  });
  const {
    editorNote,
    activeSplitNote,
    isSplitEnabled,
    showSplitPane,
    showNoteModal,
    isCreatingNote,
    openCreateNote,
    selectNone,
    handleSelectNote,
    handleListOpen,
    handleEditorDirtyChange,
    allowNextNavigation,
    blocker,
    confirmBlockedNavigation,
    cancelBlockedNavigation,
  } = session;

  const actions = useNoteActions({
    closeSidebar,
    selectNone,
  });
  const {
    persistNote,
    toggleNotePin,
    toggleNoteFavorite,
    toggleNoteArchive,
    moveNote,
    requestMoveNote,
    deleteNote,
  } = actions;

  const {
    isResizing,
    startResize,
    onKeyDown: onSplitResizeKeyDown,
  } = useSplitResize();

  useEffect(() => {
    document.body.classList.toggle("split-open", showSplitPane);
    return () => document.body.classList.remove("split-open");
  }, [showSplitPane]);

  // Stable callbacks so the tour's memoized steps don't rebuild each render.
  const openTourEditor = useCallback(() => {
    openCreateNote();
  }, [openCreateNote]);
  const closeTourEditor = useCallback(() => {
    selectNone();
  }, [selectNone]);

  const handleOpenNoteInNotebook = useCallback(
    (note: Note) => {
      openNoteInNotebook(note.notebookId, note.id);
    },
    [openNoteInNotebook],
  );

  const openSearchNote = useCallback(
    (note: Note) => {
      if (isSplitEnabled) {
        handleSelectNote(note);
        return;
      }
      openNoteInNotebook(note.notebookId, note.id);
    },
    [isSplitEnabled, handleSelectNote, openNoteInNotebook],
  );

  const handleNoteSave = useCallback(
    (noteData: NoteSaveInput): Note | undefined => {
      const targetId = route.isNewNote ? null : route.noteId;
      const result = persistNote(targetId, noteData);
      if (route.isNewNote && result) {
        allowNextNavigation();
        replaceWithNote(result.id);
      }
      return result;
    },
    [
      route.isNewNote,
      route.noteId,
      persistNote,
      allowNextNavigation,
      replaceWithNote,
    ],
  );

  const editorCallbacks: WorkspaceEditorCallbacks = useMemo(
    () => ({
      onSave: handleNoteSave,
      onDeleteTag: actions.deleteTag,
      onDelete: actions.deleteNoteById,
      onDirtyChange: handleEditorDirtyChange,
      onClose: selectNone,
    }),
    [
      handleNoteSave,
      actions.deleteTag,
      actions.deleteNoteById,
      handleEditorDirtyChange,
      selectNone,
    ],
  );

  const handlers: NoteListHandlers = useMemo(
    () => ({
      onOpen: handleListOpen,
      onTogglePin: toggleNotePin,
      onToggleFavorite: toggleNoteFavorite,
      onToggleArchive: toggleNoteArchive,
      onMove: moveNote,
      onRequestMove: requestMoveNote,
      onRequestDelete: deleteNote,
    }),
    [
      handleListOpen,
      toggleNotePin,
      toggleNoteFavorite,
      toggleNoteArchive,
      moveNote,
      requestMoveNote,
      deleteNote,
    ],
  );

  const handleCreateNotebook = useCallback(() => {
    startAddingNotebook();
    setSidebarOpen(true);
  }, [startAddingNotebook]);

  const isSettingsOpen = route.overlay?.kind === "settings";
  const isBlocked = blocker.state === "blocked";

  const anyModalOpen =
    route.overlay !== null ||
    showNoteModal ||
    Boolean(actions.confirm) ||
    Boolean(actions.moveNoteTarget) ||
    isTourOpen ||
    isBlocked;

  useActionHotkey("newNote", openCreateNote, { enabled: !anyModalOpen });
  useActionHotkey("openSearch", () => openSearch(), {
    enabled: !anyModalOpen,
  });
  useActionHotkey("toggleTheme", toggleTheme, { enabled: !anyModalOpen });
  useActionHotkey("shortcutHelp", () => openShortcuts(), {
    enabled: !anyModalOpen,
  });

  return (
    <>
      <Sidebar
        open={sidebarOpen}
        base={route.base}
        activeNotebookId={route.base === "notebook" ? route.notebookId : null}
        onClose={closeSidebar}
        onNewNote={openCreateNote}
        onTogglePin={actions.toggleNotebookPin}
        onRequestDeleteNotebook={actions.requestDeleteNotebook}
      />

      <div
        className={`overlay${sidebarOpen ? " active" : ""}`}
        onClick={closeSidebar}
      />

      <div className="app-content">
        <main className="main">
          <Header isSettingsOpen={isSettingsOpen} onOpenSidebar={openSidebar} />

          <MainPanel
            view={view}
            isSplitEnabled={isSplitEnabled}
            handlers={handlers}
            onArchiveSelected={actions.archiveNotes}
            onUnarchiveSelected={actions.unarchiveNotes}
            onOpenNoteInNotebook={handleOpenNoteInNotebook}
            onNewNote={openCreateNote}
            onCreateNotebook={handleCreateNotebook}
          />
        </main>

        {showSplitPane && (
          <SplitEditorPane
            isCreatingNote={isCreatingNote}
            note={activeSplitNote}
            isResizing={isResizing}
            onResizeStart={startResize}
            onResizeKeyDown={onSplitResizeKeyDown}
            editorCallbacks={editorCallbacks}
          />
        )}
      </div>

      <WorkspaceModals
        showNoteModal={showNoteModal}
        editorNote={editorNote}
        isCreatingNote={isCreatingNote}
        editorCallbacks={editorCallbacks}
        actions={actions}
        onOpenSearchNote={openSearchNote}
        onCreateNotebook={handleCreateNotebook}
        isNavigationBlocked={isBlocked}
        onConfirmNavigationBlock={confirmBlockedNavigation}
        onCancelNavigationBlock={cancelBlockedNavigation}
      />

      <Tour
        onOpenSidebar={openSidebar}
        onCloseSidebar={closeSidebar}
        onOpenEditor={openTourEditor}
        onCloseEditor={closeTourEditor}
      />

      <ToastRegion />
    </>
  );
};

export default App;
