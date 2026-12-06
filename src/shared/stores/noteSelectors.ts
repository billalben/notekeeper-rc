import { useMemo } from "react";
import { countTagUsageMap, resolveActiveNotebook } from "@/shared/lib/notes";
import type { Notebook } from "@/shared/types";
import { useNoteStore } from "./useNoteStore";

/**
 * Derived note-store data shared across the workspace. Each hook subscribes to
 * the raw `notebooks` slice and memoizes the derivation, so components can read
 * what they need instead of having it threaded through the app shell.
 */

/** Notebooks that are not in the trash, in sidebar order. */
export const useVisibleNotebooks = (): Notebook[] => {
  const notebooks = useNoteStore((state) => state.notebooks);
  return useMemo(
    () => notebooks.filter((notebook) => notebook.deletedAt === null),
    [notebooks],
  );
};

/** Lower-cased tag → number of notes using it, across every notebook. */
export const useTagUsage = (): Record<string, number> => {
  const notebooks = useNoteStore((state) => state.notebooks);
  return useMemo(() => countTagUsageMap(notebooks), [notebooks]);
};

/** Visible notebook id → name, for labelling notes outside their notebook. */
export const useNotebookNames = (): Record<string, string> => {
  const visibleNotebooks = useVisibleNotebooks();
  return useMemo(
    () =>
      Object.fromEntries(
        visibleNotebooks.map((notebook) => [notebook.id, notebook.name]),
      ),
    [visibleNotebooks],
  );
};

/**
 * The last-used notebook, falling back to the first visible one. This is the
 * default target for drafts opened outside a notebook route.
 */
export const useRememberedNotebook = (): Notebook | null => {
  const notebooks = useNoteStore((state) => state.notebooks);
  const rememberedId = useNoteStore((state) => state.activeNotebookId);
  return useMemo(
    () => resolveActiveNotebook(notebooks, rememberedId),
    [notebooks, rememberedId],
  );
};
