import { lazy, Suspense } from "react";
import { useTranslation } from "react-i18next";
import type { NoteActions } from "@/app/hooks/useNoteActions";
import { useWorkspaceRoute } from "@/app/router/useWorkspaceRoute";
import {
  WorkspaceNoteEditor,
  type WorkspaceEditorCallbacks,
} from "@/app/WorkspaceNoteEditor";
import { MoveNoteModal } from "@/features/notes/components/MoveNoteModal";
import { useWorkspaceNavigation } from "@/shared/hooks/useWorkspaceNavigation";
import { useVisibleNotebooks } from "@/shared/stores/noteSelectors";
import type { Note } from "@/shared/types";
import { ConfirmModal } from "@/shared/ui/ConfirmModal";

// Mounted on demand (settings, search, shortcuts), so keep them out of the
// initial bundle.
const SettingsModal = lazy(() =>
  import("@/features/settings/components/SettingsModal").then((module) => ({
    default: module.SettingsModal,
  })),
);
const CommandPalette = lazy(() =>
  import("@/features/commands/components/CommandPalette").then((module) => ({
    default: module.CommandPalette,
  })),
);
const ShortcutHelpOverlay = lazy(() =>
  import("@/features/shortcuts/components/ShortcutHelpOverlay").then(
    (module) => ({
      default: module.ShortcutHelpOverlay,
    }),
  ),
);

interface WorkspaceModalsProps {
  showNoteModal: boolean;
  editorNote: Note | null;
  isCreatingNote: boolean;
  editorCallbacks: WorkspaceEditorCallbacks;
  actions: Pick<
    NoteActions,
    | "confirm"
    | "confirmDeleteNotebook"
    | "moveNoteTarget"
    | "moveNoteToNotebook"
    | "closeMoveNote"
  >;
  onOpenSearchNote: (note: Note) => void;
  onCreateNotebook: () => void;
  isNavigationBlocked: boolean;
  onConfirmNavigationBlock: () => void;
  onCancelNavigationBlock: () => void;
}

/**
 * All workspace dialogs and overlays, rendered at the App root. Route overlays
 * (settings, search, shortcuts) open and close from the URL directly.
 */
export const WorkspaceModals = ({
  showNoteModal,
  editorNote,
  isCreatingNote,
  editorCallbacks,
  actions,
  onOpenSearchNote,
  onCreateNotebook,
  isNavigationBlocked,
  onConfirmNavigationBlock,
  onCancelNavigationBlock,
}: WorkspaceModalsProps) => {
  const { t } = useTranslation();
  const { overlay, tags: activeTags } = useWorkspaceRoute();
  const { openSettings, closeOverlay } = useWorkspaceNavigation();
  const visibleNotebooks = useVisibleNotebooks();

  const isShortcutHelpOpen = overlay?.kind === "shortcuts";

  return (
    <>
      {showNoteModal && (
        <WorkspaceNoteEditor
          variant="modal"
          note={editorNote}
          isCreatingNote={isCreatingNote}
          callbacks={editorCallbacks}
        />
      )}

      {actions.confirm && (
        <ConfirmModal
          title={actions.confirm.title}
          onConfirm={actions.confirmDeleteNotebook}
        />
      )}

      {isNavigationBlocked && (
        <ConfirmModal
          heading={t("editor.unsavedTitle")}
          description={t("editor.unsavedSwitchDescription")}
          confirmLabel={t("editor.discard")}
          stacked
          onConfirm={(isConfirm) => {
            if (isConfirm) onConfirmNavigationBlock();
            else onCancelNavigationBlock();
          }}
        />
      )}

      {actions.moveNoteTarget && (
        <MoveNoteModal
          note={actions.moveNoteTarget}
          notebooks={visibleNotebooks}
          onMove={actions.moveNoteToNotebook}
          onClose={actions.closeMoveNote}
        />
      )}

      {overlay?.kind === "settings" && (
        <Suspense fallback={null}>
          <SettingsModal
            section={overlay.section}
            isShortcutHelpOpen={isShortcutHelpOpen}
            onSelectSection={openSettings}
            onClose={closeOverlay}
          />
        </Suspense>
      )}

      {overlay?.kind === "search" && (
        <Suspense fallback={null}>
          <CommandPalette
            activeTags={activeTags}
            onOpenNote={onOpenSearchNote}
            onClose={closeOverlay}
            onCreateNotebook={onCreateNotebook}
          />
        </Suspense>
      )}

      {isShortcutHelpOpen && (
        <Suspense fallback={null}>
          <ShortcutHelpOverlay onClose={closeOverlay} />
        </Suspense>
      )}
    </>
  );
};
