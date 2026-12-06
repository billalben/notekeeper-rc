import { useEffect } from "react";
import { Navigate, Outlet, useLocation, useParams } from "react-router";
import {
  basePath,
  isSettingsSection,
  stripOverlay,
} from "@/shared/lib/workspacePaths";
import { useNoteStore } from "@/shared/stores/useNoteStore";
import type { Note } from "@/shared/types";
import { useWorkspaceRoute } from "./useWorkspaceRoute";

const findVisibleNote = (noteId: string | undefined): Note | null => {
  if (!noteId) return null;

  for (const notebook of useNoteStore.getState().notebooks) {
    if (notebook.deletedAt !== null) continue;
    const note = notebook.notes.find((item) => item.id === noteId);
    if (note && note.deletedAt === null && note.archivedAt === null) {
      return note;
    }
  }

  return null;
};

/**
 * Redirect unknown notebooks to the default workspace view, and remember a
 * valid one as the last-used notebook.
 */
export const NotebookGuard = () => {
  const { notebookId } = useParams();
  const { search } = useLocation();
  const notebooks = useNoteStore((state) => state.notebooks);
  const setActiveNotebook = useNoteStore((state) => state.setActiveNotebook);
  const exists = notebooks.some(
    (notebook) => notebook.id === notebookId && notebook.deletedAt === null,
  );

  // The URL is the source of truth while on a notebook route; remember it as
  // the default for drafts opened from other views.
  useEffect(() => {
    if (exists && notebookId) setActiveNotebook(notebookId);
  }, [exists, notebookId, setActiveNotebook]);

  return exists ? <Outlet /> : <Navigate to={`/all${search}`} replace />;
};

/** Redirect missing, trashed, or archived notes back to the current base. */
export const NoteGuard = () => {
  const { noteId } = useParams();
  const { search } = useLocation();
  const route = useWorkspaceRoute();
  const note = findVisibleNote(noteId);

  if (note) return <Outlet />;

  return (
    <Navigate
      to={`${basePath(route.base, route.notebookId)}${search}`}
      replace
    />
  );
};

/** A draft needs at least one writable notebook. */
export const DraftGuard = () => {
  const notebooks = useNoteStore((state) => state.notebooks);
  const { search } = useLocation();
  const route = useWorkspaceRoute();
  const hasNotebook = notebooks.some((notebook) => notebook.deletedAt === null);

  return hasNotebook ? (
    <Outlet />
  ) : (
    <Navigate
      to={`${basePath(route.base, route.notebookId)}${search}`}
      replace
    />
  );
};

/** Canonicalize unknown settings sections to `general`. */
export const SettingsSectionGuard = () => {
  const { section } = useParams();
  const { pathname, search } = useLocation();

  if (isSettingsSection(section)) return <Outlet />;

  return (
    <Navigate
      to={`${stripOverlay(pathname)}/settings/general${search}`}
      replace
    />
  );
};

/** `/all/settings` has no section yet; default to `general`. */
export const SettingsIndexRedirect = () => {
  const { pathname, search } = useLocation();
  const root = pathname.replace(/\/settings\/?$/, "");

  return <Navigate to={`${root}/settings/general${search}`} replace />;
};

/** Root `/settings/:section` links canonicalize onto the `/all` base. */
export const RootSettingsRedirect = () => {
  const { section } = useParams();
  const { search } = useLocation();
  const target = section ?? "general";

  return <Navigate to={`/all/settings/${target}${search}`} replace />;
};

/** Root `/note/...` links canonicalize onto the `/all` base. */
export const RootNoteRedirect = () => {
  const { "*": rest } = useParams();
  const { search } = useLocation();
  const suffix = rest ? `/${rest}` : "";

  return <Navigate to={`/all/note${suffix}${search}`} replace />;
};
