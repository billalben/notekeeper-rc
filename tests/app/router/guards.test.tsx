import { screen, waitFor } from "@testing-library/react";
import {
  createMemoryRouter,
  Outlet,
  useLocation,
  type RouteObject,
} from "react-router";
import { RouterProvider } from "react-router/dom";
import { beforeEach, describe, expect, it } from "vitest";
import {
  DraftGuard,
  NoteGuard,
  NotebookGuard,
  SettingsIndexRedirect,
  SettingsSectionGuard,
} from "@/app/router/guards";
import {
  baseHandle,
  DRAFT_HANDLE,
  NOTE_HANDLE,
  SEARCH_HANDLE,
  SETTINGS_HANDLE,
} from "@/app/router/handles";
import { useNoteStore } from "@/shared/stores/useNoteStore";
import { makeNote, makeNotebook } from "@tests/factories";
import { renderWithProviders } from "@tests/test-utils";

const LocationProbe = () => {
  const { pathname, search } = useLocation();
  return <output data-testid="path">{`${pathname}${search}`}</output>;
};

const overlayRoutes: RouteObject[] = [
  {
    path: "settings/:section",
    element: <SettingsSectionGuard />,
    handle: SETTINGS_HANDLE,
    children: [{ index: true, element: <div>settings</div> }],
  },
  {
    path: "settings",
    element: <SettingsIndexRedirect />,
  },
  {
    path: "search",
    handle: SEARCH_HANDLE,
    element: <div>search</div>,
  },
];

const noteRoutes: RouteObject[] = [
  {
    path: "note/new",
    element: <DraftGuard />,
    handle: DRAFT_HANDLE,
    children: [{ index: true, element: <div>draft</div> }],
  },
  {
    path: "note/:noteId",
    element: <NoteGuard />,
    handle: NOTE_HANDLE,
    children: [{ index: true, element: <div>note</div> }, ...overlayRoutes],
  },
  ...overlayRoutes,
];

const routes: RouteObject[] = [
  {
    path: "/",
    element: (
      <>
        <LocationProbe />
        <Outlet />
      </>
    ),
    children: [
      {
        path: "all",
        handle: baseHandle("all"),
        children: [{ index: true, element: <div>all</div> }, ...noteRoutes],
      },
      {
        path: "notebooks/:notebookId",
        element: <NotebookGuard />,
        handle: baseHandle("notebook"),
        children: [
          { index: true, element: <div>notebook</div> },
          ...noteRoutes,
        ],
      },
    ],
  },
];

const renderAt = (path: string) => {
  const router = createMemoryRouter(routes, { initialEntries: [path] });
  renderWithProviders(<RouterProvider router={router} />);
  return router;
};

const path = () => screen.getByTestId("path").textContent;

const seedLibrary = () => {
  const note = makeNote({ id: "note-1" });
  const notebook = makeNotebook({ id: "nb-1", notes: [note] });
  useNoteStore.setState({ notebooks: [notebook] });
};

describe("workspace guards", () => {
  beforeEach(seedLibrary);

  it("keeps valid notes on their base", async () => {
    renderAt("/all/note/note-1");

    expect(await screen.findByText("note")).toBeInTheDocument();
    expect(path()).toBe("/all/note/note-1");
  });

  it("redirects missing notes back to the base", async () => {
    renderAt("/all/note/missing");

    await waitFor(() => expect(path()).toBe("/all"));
    expect(await screen.findByText("all")).toBeInTheDocument();
  });

  it("keeps tag filters when redirecting a missing note", async () => {
    renderAt("/all/note/missing?tag=work");

    await waitFor(() => expect(path()).toBe("/all?tag=work"));
  });

  it("keeps the notebook base when a note is missing", async () => {
    renderAt("/notebooks/nb-1/note/missing");

    await waitFor(() => expect(path()).toBe("/notebooks/nb-1"));
  });

  it("redirects unknown notebooks to /all", async () => {
    renderAt("/notebooks/missing");

    await waitFor(() => expect(path()).toBe("/all"));
  });

  it("allows a draft when a writable notebook exists", async () => {
    renderAt("/all/note/new");

    expect(await screen.findByText("draft")).toBeInTheDocument();
    expect(path()).toBe("/all/note/new");
  });

  it("redirects a draft when no notebook exists", async () => {
    useNoteStore.setState({ notebooks: [] });
    renderAt("/all/note/new");

    await waitFor(() => expect(path()).toBe("/all"));
  });

  it("canonicalizes unknown settings sections", async () => {
    renderAt("/all/settings/bogus");

    await waitFor(() => expect(path()).toBe("/all/settings/general"));
    expect(await screen.findByText("settings")).toBeInTheDocument();
  });

  it("adds a default section to /settings", async () => {
    renderAt("/all/settings");

    await waitFor(() => expect(path()).toBe("/all/settings/general"));
  });
});
