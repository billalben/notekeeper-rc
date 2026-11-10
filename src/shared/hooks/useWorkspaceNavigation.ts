import { useCallback, useMemo } from "react";
import { useLocation, useNavigate } from "react-router";
import type { BaseView, Overlay } from "@/shared/types/route";
import type { SettingsSection } from "@/shared/types/settings";
import {
  appendOverlay,
  basePath,
  getTags,
  isOverlayPath,
  notePath,
  pathBase,
  stripNote,
  stripOverlay,
  withNote,
  withSearch,
  withTags,
} from "@/shared/lib/workspacePaths";

interface NavigationOptions {
  replace?: boolean;
}

const FROM_APP = { fromApp: true } as const;

/**
 * URL-first workspace navigation shared by the app shell and feature
 * components. Opening a destination pushes a history entry tagged with
 * `fromApp`; closing it reverses that push (or replaces the current entry when
 * the view was opened from a deep link).
 */
export const useWorkspaceNavigation = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { pathname, search, state } = location;

  const go = useCallback(
    (to: string, options?: NavigationOptions) => {
      if (options?.replace) {
        navigate(to, { replace: true, state: state ?? null });
        return;
      }
      navigate(to, { state: FROM_APP });
    },
    [navigate, state],
  );

  const tags = useMemo(() => getTags(new URLSearchParams(search)), [search]);

  const openBase = useCallback(
    (
      base: BaseView,
      notebookId?: string | null,
      options?: NavigationOptions,
    ) => {
      const target = basePath(base, notebookId);
      const current = pathBase(pathname);
      const sameBase =
        current.base === base &&
        (base !== "notebook" || current.notebookId === notebookId);
      const nested = pathname.includes("/note/") || isOverlayPath(pathname);
      go(target, sameBase && !nested ? { replace: true } : options);
    },
    [go, pathname],
  );

  const openNotebook = useCallback(
    (notebookId: string, options?: NavigationOptions) =>
      openBase("notebook", notebookId, options),
    [openBase],
  );

  const openNote = useCallback(
    (noteId: string, options?: NavigationOptions) =>
      go(withSearch(withNote(pathname, noteId), search), options),
    [go, pathname, search],
  );

  const openNoteInNotebook = useCallback(
    (notebookId: string, noteId: string, options?: NavigationOptions) =>
      go(
        withSearch(notePath({ base: "notebook", notebookId, noteId }), search),
        options,
      ),
    [go, search],
  );

  const openNewNote = useCallback(
    (options?: NavigationOptions) =>
      go(withSearch(withNote(pathname, "new"), search), options),
    [go, pathname, search],
  );

  const replaceWithNote = useCallback(
    (noteId: string) =>
      go(withSearch(withNote(pathname, noteId), search), { replace: true }),
    [go, pathname, search],
  );

  const openOverlay = useCallback(
    (overlay: Exclude<Overlay, null>, options?: NavigationOptions) =>
      go(
        withSearch(appendOverlay(pathname, overlay), search),
        options ?? (isOverlayPath(pathname) ? { replace: true } : undefined),
      ),
    [go, pathname, search],
  );

  const openSettings = useCallback(
    (section: SettingsSection = "general", options?: NavigationOptions) =>
      openOverlay({ kind: "settings", section }, options),
    [openOverlay],
  );

  const openSearch = useCallback(
    (options?: NavigationOptions) => openOverlay({ kind: "search" }, options),
    [openOverlay],
  );

  const openShortcuts = useCallback(
    (options?: NavigationOptions) =>
      openOverlay({ kind: "shortcuts" }, options),
    [openOverlay],
  );

  const closeOverlay = useCallback(() => {
    if (state?.fromApp) {
      navigate(-1);
      return;
    }
    go(withSearch(stripOverlay(pathname), search), { replace: true });
  }, [go, navigate, pathname, search, state]);

  const closeNote = useCallback(() => {
    if (state?.fromApp) {
      navigate(-1);
      return;
    }
    go(withSearch(stripNote(pathname), search), { replace: true });
  }, [go, navigate, pathname, search, state]);

  const setTags = useCallback(
    (next: readonly string[]) => {
      const target = withTags(stripOverlay(pathname), next);
      go(target, { replace: true });
    },
    [go, pathname],
  );

  const toggleTag = useCallback(
    (tag: string) => {
      const key = tag.toLowerCase();
      const next = tags.some((item) => item.toLowerCase() === key)
        ? tags.filter((item) => item.toLowerCase() !== key)
        : [...tags, tag];
      setTags(next);
    },
    [setTags, tags],
  );

  const removeTag = useCallback(
    (tag: string) => {
      const key = tag.toLowerCase();
      setTags(tags.filter((item) => item.toLowerCase() !== key));
    },
    [setTags, tags],
  );

  const clearTags = useCallback(() => setTags([]), [setTags]);

  return {
    tags,
    openBase,
    openNotebook,
    openNote,
    openNoteInNotebook,
    openNewNote,
    replaceWithNote,
    openOverlay,
    openSettings,
    openSearch,
    openShortcuts,
    closeOverlay,
    closeNote,
    setTags,
    toggleTag,
    removeTag,
    clearTags,
  };
};
