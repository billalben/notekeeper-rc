import { useMemo } from "react";
import { useWorkspaceRoute } from "@/app/router/useWorkspaceRoute";
import { useVisibleNotebooks } from "@/shared/stores/noteSelectors";
import { useNoteStore } from "@/shared/stores/useNoteStore";

/**
 * The notebook the workspace is focused on: the one in the URL on a notebook
 * route, otherwise the last notebook remembered in the store (the default
 * target for drafts opened from other views).
 */
export const useActiveNotebook = () => {
  const route = useWorkspaceRoute();
  const storeActiveNotebookId = useNoteStore((state) => state.activeNotebookId);
  const visibleNotebooks = useVisibleNotebooks();

  const activeNotebookId =
    route.base === "notebook" ? route.notebookId : storeActiveNotebookId;
  const activeNotebook = useMemo(
    () =>
      visibleNotebooks.find((notebook) => notebook.id === activeNotebookId) ??
      null,
    [visibleNotebooks, activeNotebookId],
  );

  return { activeNotebookId, activeNotebook };
};
