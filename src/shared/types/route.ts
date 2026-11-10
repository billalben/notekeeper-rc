import type { SettingsSection } from "./settings";

/** A top-level workspace view. Notebook routes use `notebook`. */
export type BaseView =
  | "all"
  | "recent"
  | "pinned"
  | "favorites"
  | "stats"
  | "trash"
  | "archive"
  | "notebook";

/**
 * The view the main panel renders. Notebook routes map to `notes`, matching the
 * previous UI store's naming so the note collections keep their shape.
 */
export type MainView =
  | "all"
  | "recent"
  | "notes"
  | "pinned"
  | "favorites"
  | "trash"
  | "stats"
  | "archive";

export type Overlay =
  | { kind: "settings"; section: SettingsSection }
  | { kind: "search" }
  | { kind: "shortcuts" }
  | null;

/** Everything the workspace needs to know about the current URL. */
export interface WorkspaceRoute {
  base: BaseView;
  notebookId: string | null;
  noteId: string | null;
  isNewNote: boolean;
  overlay: Overlay;
  tags: string[];
}
