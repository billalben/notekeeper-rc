import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { ItemMenu } from "@/shared/ui/ItemMenu";
import { renderWithProviders } from "@tests/test-utils";

const renderMenu = () => {
  const onEdit = vi.fn();
  const onDelete = vi.fn();

  renderWithProviders(
    <ItemMenu
      label="Actions"
      items={[
        { key: "edit", label: "Edit", icon: "edit", onSelect: onEdit },
        {
          key: "delete",
          label: "Delete",
          icon: "delete",
          onSelect: onDelete,
          danger: true,
          separatorBefore: true,
        },
      ]}
    />,
  );

  return {
    trigger: screen.getByRole("button", { name: "Actions" }),
    onEdit,
    onDelete,
  };
};

describe("ItemMenu", () => {
  it("opens and closes from the trigger", async () => {
    const user = userEvent.setup();
    const { trigger } = renderMenu();

    await user.click(trigger);
    expect(screen.getByRole("menu", { name: "Actions" })).toBeInTheDocument();
    expect(trigger).toHaveAttribute("aria-expanded", "true");

    await user.click(trigger);
    await waitFor(() =>
      expect(screen.queryByRole("menu")).not.toBeInTheDocument(),
    );
  });

  it("opens from the keyboard and closes with Escape", async () => {
    const user = userEvent.setup();
    const { trigger } = renderMenu();

    trigger.focus();
    await user.keyboard("{Enter}");
    expect(screen.getByRole("menu")).toBeInTheDocument();

    await user.keyboard("{Escape}");

    await waitFor(() =>
      expect(screen.queryByRole("menu")).not.toBeInTheDocument(),
    );
    expect(trigger).toHaveFocus();
  });

  it("runs the selected action and closes", async () => {
    const user = userEvent.setup();
    const { trigger, onEdit } = renderMenu();

    await user.click(trigger);
    await user.click(screen.getByRole("menuitem", { name: "Edit" }));

    expect(onEdit).toHaveBeenCalledTimes(1);
    await waitFor(() =>
      expect(screen.queryByRole("menu")).not.toBeInTheDocument(),
    );
    expect(trigger).toHaveFocus();
  });

  it("navigates with the arrow keys and runs the highlighted item with Enter", async () => {
    const user = userEvent.setup();
    const { trigger, onDelete } = renderMenu();

    trigger.focus();
    await user.keyboard("{ArrowDown}");
    expect(screen.getByRole("menu")).toBeInTheDocument();

    await user.keyboard("{ArrowDown}{Enter}");

    expect(onDelete).toHaveBeenCalledTimes(1);
  });

  it("does not run a disabled item", async () => {
    const user = userEvent.setup();
    const onDisabled = vi.fn();

    renderWithProviders(
      <ItemMenu
        label="Actions"
        items={[
          {
            key: "disabled",
            label: "Unavailable",
            icon: "lock",
            disabled: true,
            onSelect: onDisabled,
          },
        ]}
      />,
    );

    const trigger = screen.getByRole("button", { name: "Actions" });
    await user.click(trigger);

    const item = screen.getByRole("menuitem", { name: "Unavailable" });
    expect(item).toHaveAttribute("aria-disabled", "true");

    await user.click(item);
    expect(onDisabled).not.toHaveBeenCalled();
  });

  it("closes when clicking outside", async () => {
    const user = userEvent.setup();
    const { trigger } = renderMenu();

    await user.click(trigger);
    expect(screen.getByRole("menu")).toBeInTheDocument();

    await user.click(document.body);

    await waitFor(() =>
      expect(screen.queryByRole("menu")).not.toBeInTheDocument(),
    );
  });
});
