import { useState } from "react";
import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import i18n from "@/app/i18n";
import { useSettingsStore } from "@/shared/stores/useSettingsStore";
import { ConfirmModal } from "@/shared/ui/ConfirmModal";
import { renderWithProviders } from "@tests/test-utils";

const overlay = () => {
  const element = document.querySelector(".modal-overlay");
  if (!element) throw new Error("modal overlay not found");
  return element;
};

const DialogHarness = () => {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button type="button" onClick={() => setOpen(true)}>
        Open dialog
      </button>
      {open && <ConfirmModal title="Note" onConfirm={() => setOpen(false)} />}
    </>
  );
};

describe("ConfirmModal", () => {
  it("renders the heading and both actions", () => {
    renderWithProviders(<ConfirmModal title="Note" onConfirm={vi.fn()} />);

    expect(screen.getByRole("heading", { name: /Note/ })).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: i18n.t("common.cancel") }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: i18n.t("confirm.delete") }),
    ).toBeInTheDocument();
  });

  it("confirms and cancels through the buttons", async () => {
    const user = userEvent.setup();
    const onConfirm = vi.fn();
    renderWithProviders(<ConfirmModal title="Note" onConfirm={onConfirm} />);

    await user.click(
      screen.getByRole("button", { name: i18n.t("confirm.delete") }),
    );
    expect(onConfirm).toHaveBeenLastCalledWith(true);

    await user.click(
      screen.getByRole("button", { name: i18n.t("common.cancel") }),
    );
    expect(onConfirm).toHaveBeenLastCalledWith(false);
  });

  it("cancels when Escape is pressed", async () => {
    const user = userEvent.setup();
    const onConfirm = vi.fn();
    renderWithProviders(<ConfirmModal title="Note" onConfirm={onConfirm} />);

    await user.keyboard("{Escape}");

    await waitFor(() => expect(onConfirm).toHaveBeenCalledWith(false));
  });

  it("moves focus into the dialog and restores it on close", async () => {
    const user = userEvent.setup();
    renderWithProviders(<DialogHarness />);

    const trigger = screen.getByRole("button", { name: "Open dialog" });
    await user.click(trigger);

    await waitFor(() =>
      expect(
        screen.getByRole("button", { name: i18n.t("common.cancel") }),
      ).toHaveFocus(),
    );

    await user.keyboard("{Escape}");

    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
    );
    expect(trigger).toHaveFocus();
  });

  it("only closes on a backdrop click when the setting allows it", async () => {
    const user = userEvent.setup();
    const onConfirm = vi.fn();
    renderWithProviders(<ConfirmModal title="Note" onConfirm={onConfirm} />);

    await user.click(overlay());
    expect(onConfirm).not.toHaveBeenCalled();

    useSettingsStore
      .getState()
      .setEditorSettings({ closeModalOnBackdropClick: true });

    await user.click(overlay());
    await waitFor(() => expect(onConfirm).toHaveBeenCalledWith(false));
  });
});
