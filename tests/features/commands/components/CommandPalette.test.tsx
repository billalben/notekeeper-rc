import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import i18n from "@/app/i18n";
import { CommandPalette } from "@/features/commands/components/CommandPalette";
import { SEARCH_HISTORY_STORAGE_KEY } from "@/shared/stores/storageKeys";
import { useNoteStore } from "@/shared/stores/useNoteStore";
import { makeNote, makeNotebook } from "@tests/factories";
import { renderWithRouter } from "@tests/test-utils";
import { useLocation } from "react-router";

const renderPalette = (
  overrides: Partial<Parameters<typeof CommandPalette>[0]> = {},
  { withNotebook = false } = {},
) => {
  if (withNotebook) {
    useNoteStore.setState({ notebooks: [makeNotebook()] });
  }

  const props = {
    activeTags: [],
    onOpenNote: vi.fn(),
    onClose: vi.fn(),
    onCreateNotebook: vi.fn(),
    ...overrides,
  };

  renderWithRouter(<CommandPalette {...props} />);

  return props;
};

const optionNames = () =>
  screen.getAllByRole("option").map((option) => option.textContent ?? "");

describe("CommandPalette", () => {
  it("focuses the search field on mount", async () => {
    renderPalette();

    await waitFor(() => expect(screen.getByRole("combobox")).toHaveFocus());
  });

  it("moves the selection with the arrow keys and runs it with Enter", async () => {
    const user = userEvent.setup();
    const props = renderPalette({}, { withNotebook: true });

    const options = screen.getAllByRole("option");
    expect(options.length).toBeGreaterThan(1);
    await waitFor(() =>
      expect(screen.getAllByRole("option")[0]).toHaveAttribute(
        "aria-selected",
        "true",
      ),
    );

    await user.keyboard("{ArrowDown}");
    await waitFor(() =>
      expect(screen.getAllByRole("option")[1]).toHaveAttribute(
        "aria-selected",
        "true",
      ),
    );

    await user.keyboard("{Enter}");

    expect(props.onCreateNotebook).toHaveBeenCalledTimes(1);
    expect(props.onClose).toHaveBeenCalledTimes(1);
  });

  it("wraps back to the last option when arrowing up from the first", async () => {
    const user = userEvent.setup();
    renderPalette({}, { withNotebook: true });

    const options = screen.getAllByRole("option");
    await waitFor(() =>
      expect(options[0]).toHaveAttribute("aria-selected", "true"),
    );

    await user.keyboard("{ArrowUp}");

    await waitFor(() => {
      const current = screen.getAllByRole("option");
      expect(current[current.length - 1]).toHaveAttribute(
        "aria-selected",
        "true",
      );
    });
  });

  it("filters the command list by the typed query", async () => {
    const user = userEvent.setup();
    renderPalette();

    await user.type(screen.getByRole("combobox"), ">settings");

    const expected = [
      "settings.sections.general",
      "settings.sections.appearance",
      "settings.sections.shortcuts",
      "settings.sections.notifications",
      "settings.sections.data",
      "settings.sections.about",
    ].map((key) => i18n.t(key));

    await waitFor(() => {
      const names = optionNames();
      expect(names).toHaveLength(expected.length);
      expected.forEach((label) => {
        expect(names.some((name) => name.includes(label))).toBe(true);
      });
    });
  });

  it("does not search notes in command-only mode", async () => {
    const user = userEvent.setup();
    const notebook = makeNotebook({
      id: "nb-1",
      name: "Work",
      notes: [makeNote({ id: "note-1", title: "Settings note" })],
    });
    useNoteStore.setState({ notebooks: [notebook] });

    renderPalette();

    await user.type(screen.getByRole("combobox"), ">settings");

    await waitFor(() => {
      expect(screen.getAllByRole("option").length).toBeGreaterThan(0);
    });

    expect(optionNames().some((name) => name.includes("Settings note"))).toBe(
      false,
    );
  });

  it("closes when Escape is pressed", async () => {
    const user = userEvent.setup();
    const props = renderPalette();

    await user.keyboard("{Escape}");

    await waitFor(() => expect(props.onClose).toHaveBeenCalledTimes(1));
  });

  it("runs a note result with Enter and remembers the search", async () => {
    const user = userEvent.setup();
    const note = makeNote({
      id: "note-1",
      title: "Project plan",
      text: "Roadmap",
    });
    useNoteStore.setState({
      notebooks: [makeNotebook({ id: "nb-1", name: "Work", notes: [note] })],
    });
    const props = renderPalette();

    await user.type(screen.getByRole("combobox"), "project");

    const option = await screen.findByRole("option", {
      name: /Project plan/,
    });
    await waitFor(() =>
      expect(option).toHaveAttribute("aria-selected", "true"),
    );

    await user.keyboard("{Enter}");

    expect(props.onOpenNote).toHaveBeenCalledWith(note);
    expect(window.localStorage.getItem(SEARCH_HISTORY_STORAGE_KEY)).toContain(
      "project",
    );
  });

  it("does not run a disabled command", async () => {
    const user = userEvent.setup();
    const props = renderPalette();

    const disabled = screen
      .getAllByRole("option")
      .find((option) => option.getAttribute("aria-disabled") === "true");

    expect(disabled).toBeDefined();
    await user.click(disabled as HTMLElement);

    expect(props.onClose).not.toHaveBeenCalled();
  });

  it("applies a recent search from the history list", async () => {
    localStorage.setItem(
      SEARCH_HISTORY_STORAGE_KEY,
      JSON.stringify(["project"]),
    );
    const user = userEvent.setup();
    renderPalette();

    await user.click(await screen.findByRole("button", { name: "project" }));

    expect(screen.getByRole("combobox")).toHaveValue("project");
  });
});

const LocationProbe = () => {
  const { pathname, search } = useLocation();
  return <output data-testid="location">{`${pathname}${search}`}</output>;
};

const renderPaletteAt = (entry: string) => {
  useNoteStore.setState({
    notebooks: [makeNotebook({ id: "nb", name: "Work" })],
  });
  renderWithRouter(
    <>
      <CommandPalette
        activeTags={["work"]}
        onOpenNote={vi.fn()}
        onClose={vi.fn()}
        onCreateNotebook={vi.fn()}
      />
      <LocationProbe />
    </>,
    { initialEntries: [entry] },
  );
};

const runCommand = async (id: string) => {
  const user = userEvent.setup();
  const option = document.querySelector<HTMLElement>(
    `[data-value="command:${id}"]`,
  );
  if (!option) throw new Error(`Missing command ${id}`);
  await user.click(option);
};

const currentLocation = () => screen.getByTestId("location").textContent;

describe("CommandPalette navigation", () => {
  it.each([
    ["view-recent", "/recent"],
    ["notebook-nb", "/notebooks/nb"],
    ["new-note", "/all/note/new?tag=work"],
    ["settings-data", "/all/settings/data?tag=work"],
    ["shortcut-help", "/all/shortcuts?tag=work"],
    ["clear-tag-filters", "/all"],
  ])("runs %s and lands on %s", async (id, expected) => {
    renderPaletteAt("/all/search?tag=work");

    await runCommand(id);

    await waitFor(() => expect(currentLocation()).toBe(expected));
  });
});
