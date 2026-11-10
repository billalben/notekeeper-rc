import { createBrowserRouter, Navigate, type RouteObject } from "react-router";
import App from "@/app/App";
import { BASE_VIEWS } from "@/shared/lib/workspacePaths";
import type { BaseView } from "@/shared/types/route";
import {
  DraftGuard,
  NoteGuard,
  NotebookGuard,
  RootNoteRedirect,
  RootSettingsRedirect,
  SettingsIndexRedirect,
  SettingsSectionGuard,
} from "./guards";
import {
  baseHandle,
  DRAFT_HANDLE,
  NOTE_HANDLE,
  SEARCH_HANDLE,
  SETTINGS_HANDLE,
  SHORTCUTS_HANDLE,
} from "./handles";

const overlayRoutes = (): RouteObject[] => [
  {
    path: "settings/:section",
    element: <SettingsSectionGuard />,
    handle: SETTINGS_HANDLE,
  },
  {
    path: "settings",
    element: <SettingsIndexRedirect />,
  },
  { path: "search", handle: SEARCH_HANDLE },
  { path: "shortcuts", handle: SHORTCUTS_HANDLE },
];

const noteRoutes = (): RouteObject[] => [
  {
    path: "note/new",
    element: <DraftGuard />,
    handle: DRAFT_HANDLE,
  },
  {
    path: "note/:noteId",
    element: <NoteGuard />,
    handle: NOTE_HANDLE,
    children: overlayRoutes(),
  },
  ...overlayRoutes(),
];

const baseRoute = (base: BaseView): RouteObject => ({
  path: base === "notebook" ? "notebooks/:notebookId" : base,
  element: base === "notebook" ? <NotebookGuard /> : undefined,
  handle: baseHandle(base),
  children: noteRoutes(),
});

/**
 * The workspace route tree. `App` owns the shell; the matched child routes are
 * markers that provide guards, canonical redirects, and `handle` metadata for
 * `useWorkspaceRoute`.
 */
export const appRoutes: RouteObject[] = [
  {
    path: "/",
    element: <App />,
    children: [
      { index: true, element: <Navigate to="/all" replace /> },
      ...BASE_VIEWS.map(baseRoute),
      {
        path: "settings/:section",
        element: <RootSettingsRedirect />,
      },
      {
        path: "settings",
        element: <Navigate to="/all/settings/general" replace />,
      },
      { path: "search", element: <Navigate to="/all/search" replace /> },
      {
        path: "shortcuts",
        element: <Navigate to="/all/shortcuts" replace />,
      },
      { path: "note/*", element: <RootNoteRedirect /> },
      { path: "*", element: <Navigate to="/all" replace /> },
    ],
  },
];

export const createAppRouter = () => createBrowserRouter(appRoutes);
