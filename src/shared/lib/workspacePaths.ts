import type { SettingsSection } from "@/shared/types/settings";
import type { BaseView, MainView, Overlay } from "@/shared/types/route";

export const BASE_VIEWS: readonly BaseView[] = [
  "all",
  "recent",
  "pinned",
  "favorites",
  "stats",
  "trash",
  "archive",
  "notebook",
];

const SETTINGS_SECTIONS: readonly SettingsSection[] = [
  "general",
  "appearance",
  "shortcuts",
  "notifications",
  "data",
  "about",
];

export const isSettingsSection = (
  value: string | undefined,
): value is SettingsSection =>
  value !== undefined && SETTINGS_SECTIONS.includes(value as SettingsSection);

const isBaseView = (value: string | undefined): value is BaseView =>
  value !== undefined && BASE_VIEWS.includes(value as BaseView);

/** Map a URL base to the main panel's view name. */
export const toMainView = (base: BaseView): MainView =>
  base === "notebook" ? "notes" : base;

/** Map a main panel view back to the URL base. */
export const toBaseView = (view: MainView): BaseView =>
  view === "notes" ? "notebook" : view;

const decode = (value: string): string => {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
};

export const basePath = (
  base: BaseView,
  notebookId?: string | null,
): string => {
  if (base === "notebook") {
    return notebookId ? `/notebooks/${encodeURIComponent(notebookId)}` : "/all";
  }
  return `/${base}`;
};

interface NotePathInput {
  base: BaseView;
  notebookId?: string | null;
  noteId?: string | null;
  isNew?: boolean;
}

export const notePath = ({
  base,
  notebookId = null,
  noteId = null,
  isNew = false,
}: NotePathInput): string => {
  const root = basePath(base, notebookId);
  if (isNew) return `${root}/note/new`;
  return noteId ? `${root}/note/${encodeURIComponent(noteId)}` : root;
};

export const withTags = (path: string, tags: readonly string[]): string => {
  if (tags.length === 0) return path;
  const params = new URLSearchParams();
  tags.forEach((tag) => params.append("tag", tag));
  const separator = path.includes("?") ? "&" : "?";
  return `${path}${separator}${params.toString()}`;
};

/** Read and de-duplicate `?tag=` values, preserving the first spelling. */
export const getTags = (params: URLSearchParams): string[] => {
  const seen = new Set<string>();
  const tags: string[] = [];

  params.getAll("tag").forEach((value) => {
    const tag = value.trim();
    if (!tag) return;
    const key = tag.toLowerCase();
    if (seen.has(key)) return;
    seen.add(key);
    tags.push(tag);
  });

  return tags;
};

/**
 * Read the note segment from a pathname. Returns `isNew` for the static
 * `/note/new` segment and a decoded id otherwise.
 */
export const getNoteParam = (
  pathname: string,
): { noteId: string | null; isNew: boolean } => {
  const match = pathname.match(/\/note\/([^/]+)/);
  if (!match) return { noteId: null, isNew: false };

  const value = match[1];
  if (value === "new") return { noteId: null, isNew: true };
  return { noteId: decode(value), isNew: false };
};

/** Whether the pathname ends in an overlay segment. */
export const isOverlayPath = (pathname: string): boolean =>
  /\/(settings\/[^/]+|search|shortcuts)$/.test(pathname);

const trimTrailing = (pathname: string): string =>
  pathname.length > 1 ? pathname.replace(/\/+$/, "") : pathname;

const OVERLAY_SUFFIX = /\/(settings\/[^/]+|search|shortcuts)$/;

/** Remove a trailing overlay segment from a pathname. */
export const stripOverlay = (pathname: string): string => {
  const stripped = trimTrailing(pathname).replace(OVERLAY_SUFFIX, "");
  return stripped || "/";
};

/** Remove a trailing note segment (and any overlay) from a pathname. */
export const stripNote = (pathname: string): string => {
  const stripped = stripOverlay(pathname).replace(/\/note\/(new|[^/]+)$/, "");
  return stripped || "/";
};

/** Add or replace the overlay on a pathname. */
export const appendOverlay = (
  pathname: string,
  overlay: Exclude<Overlay, null>,
): string => {
  const root = stripOverlay(pathname);
  if (overlay.kind === "settings") {
    return `${root}/settings/${overlay.section}`;
  }
  return `${root}/${overlay.kind}`;
};

/** Add or replace the note segment on a pathname. */
export const withNote = (pathname: string, noteId: string): string =>
  `${stripNote(pathname)}/note/${encodeURIComponent(noteId)}`;

/** Append an existing query string (including its leading `?`). */
export const withSearch = (path: string, search: string): string => {
  if (!search) return path;
  return `${path}${search.startsWith("?") ? search : `?${search}`}`;
};

/** Read the base view and notebook id from a pathname. */
export const pathBase = (
  pathname: string,
): { base: BaseView; notebookId: string | null } => {
  const segments = trimTrailing(pathname).split("/").filter(Boolean);
  const head = segments[0];

  if (head === "notebooks") {
    const notebookId = segments[1] ? decode(segments[1]) : null;
    return { base: "notebook", notebookId };
  }

  if (isBaseView(head) && head !== "notebook") {
    return { base: head, notebookId: null };
  }

  return { base: "all", notebookId: null };
};
