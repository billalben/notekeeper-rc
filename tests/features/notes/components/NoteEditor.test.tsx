import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import i18n from "@/app/i18n";
import { NoteEditor } from "@/features/notes/components/NoteEditor";
import type { NoteSaveInput } from "@/features/notes/types";
import { useSettingsStore } from "@/shared/stores/useSettingsStore";
import { makeNote, makeNotebook } from "@tests/factories";
import { renderWithRouter } from "@tests/test-utils";

const notebook = makeNotebook({ id: "nb-1", name: "Work" });

const renderEditor = (
  overrides: Partial<Parameters<typeof NoteEditor>[0]> = {},
  { autosave = false }: { autosave?: boolean } = {},
) => {
  useSettingsStore.getState().setEditorSettings({ autosave });

  const onSave = vi.fn((data: NoteSaveInput) => makeNote(data));
  const props: Parameters<typeof NoteEditor>[0] = {
    noteId: "note-1",
    title: "Original title",
    text: "Original body",
    notebookId: notebook.id,
    notebooks: [notebook],
    tagSuggestions: [],
    tagUsage: {},
    isNew: false,
    onSave,
    onCreateTag: vi.fn(),
    onDeleteTag: vi.fn(),
    onClose: vi.fn(),
    ...overrides,
  };

  renderWithRouter(<NoteEditor {...props} />);

  return { props, onSave };
};

const titleField = () =>
  screen.getByRole("textbox", { name: i18n.t("editor.titlePlaceholder") });
const bodyField = () =>
  screen.getByRole("textbox", { name: i18n.t("editor.bodyPlaceholder") });
const status = () => screen.getByRole("status");
const saveButton = () =>
  screen.getByRole("button", {
    name: (name: string) => name.startsWith(i18n.t("editor.save")),
  });
const closeButton = () =>
  screen.getByRole("button", { name: i18n.t("common.close") });
const confirmDialog = () =>
  screen.getByRole("dialog", { name: i18n.t("editor.unsavedTitle") });

describe("NoteEditor save flow", () => {
  it("saves an edited note with the Save button", async () => {
    const user = userEvent.setup();
    const { onSave } = renderEditor();

    await user.clear(titleField());
    await user.type(titleField(), "Groceries");
    await user.clear(bodyField());
    await user.type(bodyField(), "Milk and eggs");

    expect(status()).toHaveTextContent(i18n.t("editor.statusDirty"));
    expect(saveButton()).toBeEnabled();

    await user.click(saveButton());

    expect(onSave).toHaveBeenCalledTimes(1);
    expect(onSave).toHaveBeenCalledWith({
      title: "Groceries",
      text: "Milk and eggs",
      tags: [],
      notebookId: "nb-1",
      favorite: false,
    });
    expect(status()).toHaveTextContent(i18n.t("editor.statusSaved"));
    expect(saveButton()).toBeDisabled();
  });

  it("keeps Save disabled until a new note has content", async () => {
    const user = userEvent.setup();
    const { onSave } = renderEditor({
      noteId: undefined,
      title: "",
      text: "",
      isNew: true,
    });

    expect(saveButton()).toBeDisabled();

    await user.type(titleField(), "First note");

    expect(saveButton()).toBeEnabled();

    await user.click(saveButton());

    expect(onSave).toHaveBeenCalledWith(
      expect.objectContaining({ title: "First note", text: "" }),
    );
    expect(status()).toHaveTextContent(i18n.t("editor.statusSaved"));
  });

  it("restores the saved snapshot with Discard", async () => {
    const user = userEvent.setup();
    renderEditor();

    await user.type(titleField(), " changed");
    expect(saveButton()).toBeEnabled();

    await user.click(
      screen.getByRole("button", { name: i18n.t("editor.discard") }),
    );

    expect(titleField()).toHaveValue("Original title");
    expect(status()).toHaveTextContent(i18n.t("editor.statusSaved"));
    expect(saveButton()).toBeDisabled();
  });

  it("autosaves the draft after the debounce", async () => {
    const user = userEvent.setup();
    const { onSave } = renderEditor({}, { autosave: true });

    await user.type(bodyField(), "!");

    expect(onSave).not.toHaveBeenCalled();
    expect(status()).toHaveTextContent(i18n.t("editor.statusSaving"));

    await waitFor(() => expect(onSave).toHaveBeenCalledTimes(1), {
      timeout: 2000,
    });

    expect(onSave).toHaveBeenCalledWith(
      expect.objectContaining({ text: "Original body!" }),
    );
    expect(status()).toHaveTextContent(i18n.t("editor.statusSaved"));
  });

  it("flushes a pending autosave when the editor closes", async () => {
    const user = userEvent.setup({ delay: null });
    const { onSave, props } = renderEditor({}, { autosave: true });

    await user.type(bodyField(), "!");
    expect(onSave).not.toHaveBeenCalled();

    await user.click(closeButton());

    expect(onSave).toHaveBeenCalledTimes(1);
    expect(onSave).toHaveBeenCalledWith(
      expect.objectContaining({ text: "Original body!" }),
    );
    expect(props.onClose).toHaveBeenCalledTimes(1);
    expect(
      screen.queryByRole("heading", {
        name: i18n.t("editor.unsavedTitle"),
      }),
    ).not.toBeInTheDocument();
  });

  it("asks before closing when manual edits are unsaved", async () => {
    const user = userEvent.setup();
    const { props } = renderEditor();

    await user.type(bodyField(), "!");
    await user.click(closeButton());

    const dialog = confirmDialog();
    expect(
      within(dialog).getByRole("heading", {
        name: i18n.t("editor.unsavedTitle"),
      }),
    ).toBeInTheDocument();

    await user.click(
      within(dialog).getByRole("button", { name: i18n.t("common.cancel") }),
    );

    expect(props.onClose).not.toHaveBeenCalled();
    await waitFor(() =>
      expect(
        screen.queryByRole("heading", {
          name: i18n.t("editor.unsavedTitle"),
        }),
      ).not.toBeInTheDocument(),
    );

    await user.click(closeButton());
    await user.click(
      within(confirmDialog()).getByRole("button", {
        name: i18n.t("editor.discard"),
      }),
    );

    expect(props.onClose).toHaveBeenCalledTimes(1);
  });
});

describe("NoteEditor modal shell", () => {
  it("renders as a dialog named after the note", () => {
    renderEditor();

    expect(
      screen.getByRole("dialog", { name: "Original title" }),
    ).toBeInTheDocument();
  });

  it("focuses the body when opening an existing note", async () => {
    renderEditor();
    await waitFor(() => expect(bodyField()).toHaveFocus());
  });

  it("focuses the title when drafting a new note", async () => {
    renderEditor({ noteId: undefined, title: "", text: "", isNew: true });
    await waitFor(() => expect(titleField()).toHaveFocus());
  });

  it("closes when the backdrop is pressed", () => {
    const { props } = renderEditor();

    fireEvent.mouseDown(screen.getByRole("dialog", { name: "Original title" }));

    expect(props.onClose).toHaveBeenCalledTimes(1);
  });

  it("ignores presses inside the editor card", () => {
    const { props } = renderEditor();

    fireEvent.mouseDown(bodyField());

    expect(props.onClose).not.toHaveBeenCalled();
  });
});

describe("NoteEditor actions", () => {
  it("splits a pasted 'title, blank line, body' across both fields", async () => {
    renderEditor({ noteId: undefined, title: "", text: "", isNew: true });

    fireEvent.paste(titleField(), {
      clipboardData: {
        getData: () => "Shopping list\r\n\r\nMilk\nEggs",
      },
    });

    expect(titleField()).toHaveValue("Shopping list");
    expect(bodyField()).toHaveValue("Milk\nEggs");
  });

  it("leaves a paste alone once the note has content", () => {
    renderEditor();

    const notPrevented = fireEvent.paste(titleField(), {
      clipboardData: { getData: () => "A\n\nB" },
    });

    expect(notPrevented).toBe(true);
    expect(titleField()).toHaveValue("Original title");
  });

  it("moves to the body when Enter is pressed in the title", async () => {
    const user = userEvent.setup();
    renderEditor();

    await user.click(titleField());
    await user.keyboard("{Enter}");

    expect(bodyField()).toHaveFocus();
    expect(titleField()).toHaveValue("Original title");
  });

  it("copies the title and body and shows copied feedback", async () => {
    const user = userEvent.setup();
    const writeText = vi
      .spyOn(navigator.clipboard, "writeText")
      .mockResolvedValue();
    renderEditor();

    await user.click(
      screen.getByRole("button", { name: i18n.t("editor.copyNote") }),
    );

    expect(writeText).toHaveBeenCalledWith("Original title\n\nOriginal body");
    expect(
      await screen.findByRole("button", { name: i18n.t("editor.copied") }),
    ).toBeInTheDocument();
    writeText.mockRestore();
  });
});
