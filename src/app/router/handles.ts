import type { BaseView } from "@/shared/types/route";

/**
 * Metadata attached to route definitions. The workspace layout reads these
 * handles through `useMatches()` to derive the current view without parsing
 * the pathname again.
 */
export type WorkspaceRouteHandle =
  | { kind: "base"; base: BaseView }
  | { kind: "note" }
  | { kind: "draft" }
  | { kind: "settings" }
  | { kind: "search" }
  | { kind: "shortcuts" };

export const baseHandle = (base: BaseView): WorkspaceRouteHandle => ({
  kind: "base",
  base,
});

export const NOTE_HANDLE: WorkspaceRouteHandle = { kind: "note" };
export const DRAFT_HANDLE: WorkspaceRouteHandle = { kind: "draft" };
export const SETTINGS_HANDLE: WorkspaceRouteHandle = { kind: "settings" };
export const SEARCH_HANDLE: WorkspaceRouteHandle = { kind: "search" };
export const SHORTCUTS_HANDLE: WorkspaceRouteHandle = { kind: "shortcuts" };
