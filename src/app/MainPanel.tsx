import { lazy, Suspense } from "react";
import { useTranslation } from "react-i18next";
import { ArchiveView } from "@/features/archive/components/ArchiveView";
import { TagFilterBar } from "@/features/tags/components/TagFilterBar";
import { NotesPanel } from "@/features/notes/components/NotesPanel";
import { TrashView } from "@/features/trash/components/TrashView";
import { useActiveNotebook } from "@/app/hooks/useActiveNotebook";
import { useWorkspaceRoute } from "@/app/router/useWorkspaceRoute";
import { useNoteCollections } from "@/features/notes/hooks/useNoteCollections";
import type { NoteListHandlers } from "@/features/notes/types";
import { useWorkspaceNavigation } from "@/shared/hooks/useWorkspaceNavigation";
import {
  useNotebookNames,
  useVisibleNotebooks,
} from "@/shared/stores/noteSelectors";
import { useNoteStore } from "@/shared/stores/useNoteStore";
import type { MainView } from "@/shared/types/route";
import type { Note } from "@/shared/types";
import { Fab } from "@/shared/ui/Fab";
import { Icon } from "@/shared/ui/Icon";

const StatisticsView = lazy(() =>
  import("@/features/statistics/components/StatisticsView").then((module) => ({
    default: module.StatisticsView,
  })),
);

export interface MainPanelProps {
  view: MainView;
  isSplitEnabled: boolean;
  handlers: NoteListHandlers;
  onArchiveSelected: (notes: Note[]) => void;
  onUnarchiveSelected: (notes: Note[]) => void;
  /** Opens a note inside its own notebook (Recent and Statistics). */
  onOpenNoteInNotebook: (note: Note) => void;
  onNewNote: () => void;
  onCreateNotebook: () => void;
}

/**
 * The main content area for the current view. Reads the note lists, tag filter
 * and notebook data it shows from the route and stores; the shell only passes
 * the view and the note actions.
 */
export const MainPanel = ({
  view,
  isSplitEnabled,
  handlers,
  onArchiveSelected,
  onUnarchiveSelected,
  onOpenNoteInNotebook,
  onNewNote,
  onCreateNotebook,
}: MainPanelProps) => {
  const route = useWorkspaceRoute();
  const { toggleTag } = useWorkspaceNavigation();
  const notebooks = useNoteStore((state) => state.notebooks);
  const allTags = useNoteStore((state) => state.tags);
  const visibleNotebooks = useVisibleNotebooks();
  const notebookNames = useNotebookNames();
  const { activeNotebook } = useActiveNotebook();

  const activeTags = route.tags;
  const isFiltering = activeTags.length > 0;
  const tagFilterLabel = activeTags.map((tag) => `#${tag}`).join(", ");
  const activeNotebookName = activeNotebook?.name ?? "";
  const hasVisibleNotebooks = visibleNotebooks.length > 0;
  const selectedNoteId = route.noteId;

  const { activeNotes, favoriteNotes, pinnedNotes, allNotes, recentNotes } =
    useNoteCollections({ notebooks, activeNotebook, activeTags, view });

  const { t } = useTranslation();

  if (view === "stats") {
    return (
      <Suspense fallback={null}>
        <StatisticsView
          onOpenNote={onOpenNoteInNotebook}
          onNewNote={onNewNote}
        />
      </Suspense>
    );
  }

  if (view === "trash") return <TrashView />;

  if (view === "archive") {
    return (
      <ArchiveView
        handlers={handlers}
        onUnarchiveSelected={onUnarchiveSelected}
      />
    );
  }

  const listProps = {
    canMoveToNotebook: visibleNotebooks.length > 1,
    selectedNoteId: isSplitEnabled ? selectedNoteId : undefined,
    onArchiveSelected,
    selectionDisabled: isSplitEnabled && selectedNoteId !== null,
    ...handlers,
  };

  if (view === "all") {
    return (
      <NotesPanel
        key="all"
        title={t("notes.allNotes")}
        notes={allNotes}
        notebookNames={notebookNames}
        emptyMessage={t("notes.noNotesYet")}
        emptyIcon="note_stack"
        {...listProps}
      />
    );
  }

  if (view === "recent") {
    return (
      <NotesPanel
        key="recent"
        title={t("notes.recent")}
        notes={recentNotes}
        notebookNames={notebookNames}
        emptyMessage={t("notes.noRecent")}
        emptyIcon="history"
        {...listProps}
        onOpen={isSplitEnabled ? handlers.onOpen : onOpenNoteInNotebook}
      />
    );
  }

  if (view === "pinned") {
    return (
      <NotesPanel
        key="pinned"
        title={t("notes.pinned")}
        notes={pinnedNotes}
        notebookNames={notebookNames}
        emptyMessage={t("notes.noPinned")}
        emptyIcon="push_pin"
        {...listProps}
      />
    );
  }

  if (view === "favorites") {
    return (
      <NotesPanel
        key="favorites"
        title={t("notes.favorites")}
        notes={favoriteNotes}
        notebookNames={notebookNames}
        emptyMessage={t("notes.noFavorites")}
        emptyIcon="star"
        {...listProps}
      />
    );
  }

  return (
    <>
      {hasVisibleNotebooks ? (
        <NotesPanel
          key={`notebook-${activeNotebookName}-${
            isFiltering ? activeTags.join(",") : "all"
          }`}
          title={
            isFiltering
              ? t("notes.notesTagged", { tags: tagFilterLabel })
              : activeNotebookName
          }
          notes={activeNotes}
          notebookNames={isFiltering ? notebookNames : undefined}
          emptyMessage={
            isFiltering
              ? t("notes.noNotesTagged", { tags: tagFilterLabel })
              : t("notes.noNotes")
          }
          {...listProps}
        >
          <TagFilterBar
            tags={allTags}
            activeTags={activeTags}
            onToggle={toggleTag}
          />
        </NotesPanel>
      ) : (
        <>
          <h2 className="title text-title-medium" data-note-panel-title>
            {isFiltering
              ? t("notes.notesTagged", { tags: tagFilterLabel })
              : activeNotebookName}
          </h2>

          <TagFilterBar
            tags={allTags}
            activeTags={activeTags}
            onToggle={toggleTag}
          />

          <div className="note-list" data-note-panel>
            <div className="empty-notes">
              <Icon name="note_stack" />
              <div className="text-headline-small">
                {t("notes.noNotebooks")}
              </div>
              <button
                className="btn fill"
                type="button"
                onClick={onCreateNotebook}
              >
                <span className="text-label-large">
                  {t("notes.createNotebook")}
                </span>
                <div className="state-layer" />
              </button>
            </div>
          </div>
        </>
      )}

      <Fab
        label={t("notes.newNote")}
        disabled={!hasVisibleNotebooks}
        dataTour="new-note"
        onClick={onNewNote}
      />
    </>
  );
};
