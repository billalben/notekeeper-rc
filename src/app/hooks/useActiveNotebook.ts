import { useWorkspaceRoute } from "@/app/router/useWorkspaceRoute";
import {
  useRememberedNotebook,
  useVisibleNotebooks,
} from "@/shared/stores/noteSelectors";

/**
 * The notebook the workspace is focused on: the one in the URL on a notebook
 * route, otherwise the remembered notebook (or the first visible one).
 */
export const useActiveNotebook = () => {
  const route = useWorkspaceRoute();
  const visibleNotebooks = useVisibleNotebooks();
  const rememberedNotebook = useRememberedNotebook();

  const activeNotebook =
    route.base === "notebook"
      ? (visibleNotebooks.find(
          (notebook) => notebook.id === route.notebookId,
        ) ?? null)
      : rememberedNotebook;

  return { activeNotebookId: activeNotebook?.id ?? null, activeNotebook };
};
