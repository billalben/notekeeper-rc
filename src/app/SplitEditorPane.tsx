import { clsx } from "clsx";
import { useTranslation } from "react-i18next";
import type { KeyboardEvent, PointerEvent } from "react";
import {
  WorkspaceNoteEditor,
  type WorkspaceEditorCallbacks,
} from "@/app/WorkspaceNoteEditor";
import type { Note } from "@/shared/types";

interface SplitEditorPaneProps {
  isCreatingNote: boolean;
  note: Note | null;
  isResizing: boolean;
  onResizeStart: (event: PointerEvent<HTMLDivElement>) => void;
  onResizeKeyDown: (event: KeyboardEvent<HTMLDivElement>) => void;
  editorCallbacks: WorkspaceEditorCallbacks;
}

/** The right-hand editor pane used in the split presentation. */
export const SplitEditorPane = ({
  isCreatingNote,
  note,
  isResizing,
  onResizeStart,
  onResizeKeyDown,
  editorCallbacks,
}: SplitEditorPaneProps) => {
  const { t } = useTranslation();

  return (
    <aside className="split-editor" data-split-editor>
      <div
        className={clsx("split-resizer", isResizing && "resizing")}
        role="separator"
        aria-orientation="vertical"
        aria-label={t("editor.resizePane")}
        tabIndex={0}
        onPointerDown={onResizeStart}
        onKeyDown={onResizeKeyDown}
      />
      <WorkspaceNoteEditor
        key={isCreatingNote ? "new" : note?.id}
        variant="split"
        note={note}
        isCreatingNote={isCreatingNote}
        callbacks={editorCallbacks}
      />
    </aside>
  );
};
