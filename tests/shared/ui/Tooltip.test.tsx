import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { IconButton } from "@/shared/ui/IconButton";
import { renderWithProviders } from "@tests/test-utils";

describe("Tooltip", () => {
  it("shows the tooltip on hover and hides it on leave", async () => {
    const user = userEvent.setup();
    renderWithProviders(
      <IconButton icon="download" tooltip="Save note" label="Save note" />,
    );

    const button = screen.getByRole("button", { name: "Save note" });

    await user.hover(button);
    expect(await screen.findByText("Save note")).toBeInTheDocument();

    await user.unhover(button);
    await waitFor(() =>
      expect(screen.queryByText("Save note")).not.toBeInTheDocument(),
    );
  });

  it("shows the tooltip on keyboard focus and links it to the trigger", async () => {
    const user = userEvent.setup();
    renderWithProviders(
      <IconButton icon="download" tooltip="Save note" label="Save note" />,
    );

    await user.tab();

    const button = screen.getByRole("button", { name: "Save note" });
    expect(button).toHaveFocus();

    const tooltip = await screen.findByRole("tooltip");
    expect(tooltip).toHaveTextContent("Save note");
    expect(button).toHaveAccessibleDescription("Save note");
    expect(button).toHaveAttribute("aria-describedby", tooltip.id);
  });

  it("dismisses the tooltip on Escape", async () => {
    const user = userEvent.setup();
    renderWithProviders(
      <IconButton icon="download" tooltip="Save note" label="Save note" />,
    );

    await user.hover(screen.getByRole("button", { name: "Save note" }));
    expect(await screen.findByRole("tooltip")).toBeInTheDocument();

    await user.keyboard("{Escape}");
    await waitFor(() =>
      expect(screen.queryByRole("tooltip")).not.toBeInTheDocument(),
    );
  });

  it("uses the tooltip as the accessible name when no label is given", () => {
    renderWithProviders(<IconButton icon="download" tooltip="Save note" />);

    expect(
      screen.getByRole("button", { name: "Save note" }),
    ).toBeInTheDocument();
  });

  it("does not render a tooltip without a tooltip prop", () => {
    renderWithProviders(<IconButton icon="download" label="Save note" />);

    expect(
      screen.queryByText("Save note", { selector: ".tooltip" }),
    ).toBeNull();
  });
});
