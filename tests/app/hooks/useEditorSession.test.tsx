import { fireEvent, screen, waitFor } from "@testing-library/react";
import {
  createMemoryRouter,
  Outlet,
  useLocation,
  type RouteObject,
} from "react-router";
import { RouterProvider } from "react-router/dom";
import { beforeEach, describe, expect, it } from "vitest";
import { useEditorSession } from "@/app/hooks/useEditorSession";
import { baseHandle, NOTE_HANDLE } from "@/app/router/handles";
import { useWorkspaceRoute } from "@/app/router/useWorkspaceRoute";
import { useWorkspaceNavigation } from "@/shared/hooks/useWorkspaceNavigation";
import { useNoteStore } from "@/shared/stores/useNoteStore";
import { useSettingsStore } from "@/shared/stores/useSettingsStore";
import { makeNote, makeNotebook } from "@tests/factories";
import { renderWithProviders } from "@tests/test-utils";

const Harness = () => {
  const route = useWorkspaceRoute();
  const notebooks = useNoteStore((state) => state.notebooks);
  const session = useEditorSession({
    notebooks,
    visibleNotebookCount: 1,
    isWide: true,
    view: "all",
    route,
  });
  const navigation = useWorkspaceNavigation();
  const location = useLocation();

  return (
    <div>
      <output data-testid="path">{`${location.pathname}${location.search}`}</output>
      <output data-testid="blocker">{session.blocker.state}</output>

      <button
        type="button"
        onClick={() => session.handleEditorDirtyChange(true)}
      >
        dirty
      </button>
      <button
        type="button"
        onClick={() => session.handleEditorDirtyChange(false)}
      >
        clean
      </button>
      <button type="button" onClick={() => navigation.openNote("note-2")}>
        open-2
      </button>
      <button type="button" onClick={() => session.confirmBlockedNavigation()}>
        confirm
      </button>
      <button type="button" onClick={() => session.cancelBlockedNavigation()}>
        cancel
      </button>
    </div>
  );
};

const routes: RouteObject[] = [
  {
    path: "/",
    element: <Outlet />,
    children: [
      {
        path: "all",
        handle: baseHandle("all"),
        children: [
          {
            path: "note/:noteId",
            handle: NOTE_HANDLE,
            element: <Harness />,
          },
        ],
      },
    ],
  },
];

const renderHarness = (path = "/all/note/note-1") => {
  const router = createMemoryRouter(routes, { initialEntries: [path] });
  renderWithProviders(<RouterProvider router={router} />);
  return router;
};

const path = () => screen.getByTestId("path").textContent;
const blocker = () => screen.getByTestId("blocker").textContent;
const click = (name: string) => fireEvent.click(screen.getByText(name));

describe("useEditorSession navigation guard", () => {
  beforeEach(() => {
    useSettingsStore.getState().setEditorSettings({ autosave: false });
    useNoteStore.setState({
      notebooks: [
        makeNotebook({
          id: "nb-1",
          notes: [
            makeNote({ id: "note-1", notebookId: "nb-1" }),
            makeNote({ id: "note-2", notebookId: "nb-1" }),
          ],
        }),
      ],
    });
  });

  it("blocks switching away from a dirty editor", async () => {
    renderHarness();

    click("dirty");
    click("open-2");

    await waitFor(() => expect(blocker()).toBe("blocked"));
    expect(path()).toBe("/all/note/note-1");
  });

  it("proceeds after the user confirms discarding", async () => {
    renderHarness();

    click("dirty");
    click("open-2");
    await waitFor(() => expect(blocker()).toBe("blocked"));

    click("confirm");

    await waitFor(() => expect(path()).toBe("/all/note/note-2"));
    expect(blocker()).toBe("unblocked");
  });

  it("stays put when the user cancels", async () => {
    renderHarness();

    click("dirty");
    click("open-2");
    await waitFor(() => expect(blocker()).toBe("blocked"));

    click("cancel");

    await waitFor(() => expect(blocker()).toBe("unblocked"));
    expect(path()).toBe("/all/note/note-1");
  });

  it("does not block when the editor is clean", async () => {
    renderHarness();

    click("open-2");

    await waitFor(() => expect(path()).toBe("/all/note/note-2"));
    expect(blocker()).toBe("unblocked");
  });

  it("does not block when autosave is enabled", async () => {
    useSettingsStore.getState().setEditorSettings({ autosave: true });
    renderHarness();

    click("dirty");
    click("open-2");

    await waitFor(() => expect(path()).toBe("/all/note/note-2"));
  });
});
