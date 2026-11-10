import { fireEvent, screen } from "@testing-library/react";
import { useLocation, useNavigationType } from "react-router";
import { describe, expect, it } from "vitest";
import { useWorkspaceNavigation } from "@/shared/hooks/useWorkspaceNavigation";
import { renderWithRouter } from "@tests/test-utils";

interface LocationState {
  fromApp?: boolean;
}

const Probe = () => {
  const location = useLocation();
  const navigationType = useNavigationType();
  const navigation = useWorkspaceNavigation();
  const state = location.state as LocationState | null;

  return (
    <div>
      <output data-testid="path">{`${location.pathname}${location.search}`}</output>
      <output data-testid="type">{navigationType}</output>
      <output data-testid="from-app">{String(state?.fromApp ?? false)}</output>

      <button type="button" onClick={() => navigation.openNote("n1")}>
        open-note
      </button>
      <button type="button" onClick={() => navigation.openNewNote()}>
        open-new
      </button>
      <button type="button" onClick={() => navigation.replaceWithNote("n2")}>
        replace-note
      </button>
      <button
        type="button"
        onClick={() => navigation.openNoteInNotebook("nb1", "n1")}
      >
        open-note-in-notebook
      </button>
      <button type="button" onClick={() => navigation.closeNote()}>
        close-note
      </button>
      <button
        type="button"
        onClick={() => navigation.openOverlay({ kind: "search" })}
      >
        open-search
      </button>
      <button type="button" onClick={() => navigation.closeOverlay()}>
        close-overlay
      </button>
      <button type="button" onClick={() => navigation.openSettings("data")}>
        open-settings
      </button>
      <button type="button" onClick={() => navigation.openBase("trash")}>
        open-trash
      </button>
      <button type="button" onClick={() => navigation.openNotebook("nb1")}>
        open-notebook
      </button>
      <button type="button" onClick={() => navigation.toggleTag("Work")}>
        toggle-work
      </button>
      <button type="button" onClick={() => navigation.toggleTag("work")}>
        toggle-work-again
      </button>
      <button type="button" onClick={() => navigation.removeTag("work")}>
        remove-work
      </button>
      <button type="button" onClick={() => navigation.clearTags()}>
        clear-tags
      </button>
    </div>
  );
};

const renderProbe = (initialEntries: string[]) =>
  renderWithRouter(<Probe />, { initialEntries });

const path = () => screen.getByTestId("path").textContent;
const navType = () => screen.getByTestId("type").textContent;
const fromApp = () => screen.getByTestId("from-app").textContent;

const click = (name: string) => fireEvent.click(screen.getByText(name));

describe("useWorkspaceNavigation", () => {
  it("opens a note with a push and marks the entry as app navigation", () => {
    renderProbe(["/all?tag=work"]);

    click("open-note");

    expect(path()).toBe("/all/note/n1?tag=work");
    expect(fromApp()).toBe("true");
    expect(navType()).toBe("PUSH");
  });

  it("closes a note by reversing an in-app push", () => {
    renderProbe(["/all"]);
    click("open-note");

    click("close-note");

    expect(path()).toBe("/all");
    expect(navType()).toBe("POP");
  });

  it("closes a deep-linked note with a replace", () => {
    renderProbe(["/all/note/n1?tag=work"]);

    click("close-note");

    expect(path()).toBe("/all?tag=work");
    expect(navType()).toBe("REPLACE");
  });

  it("opens and closes overlays over the current note", () => {
    renderProbe(["/all/note/n1"]);

    click("open-search");
    expect(path()).toBe("/all/note/n1/search");
    expect(fromApp()).toBe("true");

    click("close-overlay");
    expect(path()).toBe("/all/note/n1");
    expect(navType()).toBe("POP");
  });

  it("replaces a deep-linked overlay instead of leaving the app", () => {
    renderProbe(["/all/note/n1/settings/data"]);

    click("close-overlay");

    expect(path()).toBe("/all/note/n1");
    expect(navType()).toBe("REPLACE");
  });

  it("switches settings sections with a replace", () => {
    renderProbe(["/all/settings/general"]);

    click("open-settings");

    expect(path()).toBe("/all/settings/data");
    expect(navType()).toBe("REPLACE");
  });

  it("opens a notebook base and a note inside it", () => {
    renderProbe(["/all"]);

    click("open-notebook");
    expect(path()).toBe("/notebooks/nb1");

    click("open-note-in-notebook");
    expect(path()).toBe("/notebooks/nb1/note/n1");
  });

  it("replaces the draft route with the saved note", () => {
    renderProbe(["/all"]);

    click("open-new");
    expect(path()).toBe("/all/note/new");

    click("replace-note");
    expect(path()).toBe("/all/note/n2");
    expect(navType()).toBe("REPLACE");
  });

  it("toggles tags case-insensitively and clears them", () => {
    renderProbe(["/all?tag=personal"]);

    click("toggle-work");
    expect(path()).toBe("/all?tag=personal&tag=Work");
    expect(navType()).toBe("REPLACE");

    click("toggle-work-again");
    expect(path()).toBe("/all?tag=personal");

    click("remove-work");
    expect(path()).toBe("/all?tag=personal");

    click("clear-tags");
    expect(path()).toBe("/all");
  });

  it("keeps tag filters when opening a note", () => {
    renderProbe(["/pinned?tag=work"]);

    click("open-note");

    expect(path()).toBe("/pinned/note/n1?tag=work");
  });
});
