import { useMatches, useSearchParams } from "react-router";
import { getTags, isSettingsSection } from "@/shared/lib/workspacePaths";
import type { BaseView, Overlay, WorkspaceRoute } from "@/shared/types/route";
import type { WorkspaceRouteHandle } from "./handles";

/**
 * Derive the workspace route from the router's matched routes. The URL is the
 * source of truth: base and notebook come from the base match, the note from
 * the note match, and the overlay from the deepest match.
 */
export const useWorkspaceRoute = (): WorkspaceRoute => {
  const matches = useMatches();
  const [searchParams] = useSearchParams();

  let base: BaseView = "all";
  let notebookId: string | null = null;
  let noteId: string | null = null;
  let isNewNote = false;
  let overlay: Overlay = null;

  matches.forEach((match) => {
    const handle = match.handle as WorkspaceRouteHandle | undefined;
    if (!handle) return;

    switch (handle.kind) {
      case "base":
        base = handle.base;
        notebookId =
          handle.base === "notebook" ? (match.params.notebookId ?? null) : null;
        break;
      case "note":
        noteId = match.params.noteId ?? null;
        break;
      case "draft":
        isNewNote = true;
        break;
      case "settings": {
        const section = match.params.section;
        overlay = {
          kind: "settings",
          section: isSettingsSection(section) ? section : "general",
        };
        break;
      }
      case "search":
        overlay = { kind: "search" };
        break;
      case "shortcuts":
        overlay = { kind: "shortcuts" };
        break;
    }
  });

  return {
    base,
    notebookId,
    noteId,
    isNewNote,
    overlay,
    tags: getTags(searchParams),
  };
};
