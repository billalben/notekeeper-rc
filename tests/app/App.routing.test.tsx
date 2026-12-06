import { waitFor } from "@testing-library/react";
import { createMemoryRouter } from "react-router";
import { RouterProvider } from "react-router/dom";
import { describe, expect, it } from "vitest";
import { appRoutes } from "@/app/router/routes";
import { useNoteStore } from "@/shared/stores/useNoteStore";
import { makeNotebook } from "@tests/factories";
import { renderWithProviders } from "@tests/test-utils";

// Mounts the real route tree under the real `App`, so the guards only run if
// the shell renders its child routes.
const renderApp = (path: string) => {
  const router = createMemoryRouter(appRoutes, { initialEntries: [path] });
  renderWithProviders(<RouterProvider router={router} />);
  return router;
};

describe("App routing", () => {
  it("redirects the root path to /all", async () => {
    const router = renderApp("/");
    await waitFor(() => expect(router.state.location.pathname).toBe("/all"));
  });

  it("redirects an unknown notebook to /all", async () => {
    const router = renderApp("/notebooks/missing");
    await waitFor(() => expect(router.state.location.pathname).toBe("/all"));
  });

  it("remembers the notebook opened from the URL", async () => {
    useNoteStore.setState({
      notebooks: [makeNotebook({ id: "work" }), makeNotebook({ id: "home" })],
      activeNotebookId: "work",
    });

    renderApp("/notebooks/home");

    await waitFor(() =>
      expect(useNoteStore.getState().activeNotebookId).toBe("home"),
    );
  });
});
