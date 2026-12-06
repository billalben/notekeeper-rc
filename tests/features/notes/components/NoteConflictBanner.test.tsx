import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import i18n from "@/app/i18n";
import { NoteConflictBanner } from "@/features/notes/components/note-editor/NoteConflictBanner";
import { renderWithProviders } from "@tests/test-utils";

describe("NoteConflictBanner", () => {
  it("announces the conflict and routes each choice", async () => {
    const user = userEvent.setup();
    const onReload = vi.fn();
    const onKeepMine = vi.fn();
    renderWithProviders(
      <NoteConflictBanner onReload={onReload} onKeepMine={onKeepMine} />,
    );

    expect(screen.getByRole("alert")).toHaveTextContent(
      i18n.t("editor.conflictTitle"),
    );

    await user.click(
      screen.getByRole("button", { name: i18n.t("editor.conflictReload") }),
    );
    expect(onReload).toHaveBeenCalledTimes(1);

    await user.click(
      screen.getByRole("button", { name: i18n.t("editor.conflictKeepMine") }),
    );
    expect(onKeepMine).toHaveBeenCalledTimes(1);
  });
});
