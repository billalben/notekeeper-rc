import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import i18n from "@/app/i18n";
import { NoteTags } from "@/features/notes/components/NoteTags";
import { renderWithProviders } from "@tests/test-utils";

const renderTags = (
  overrides: Partial<Parameters<typeof NoteTags>[0]> = {},
) => {
  const props = {
    tags: [] as string[],
    suggestions: ["work", "home", "ideas"],
    tagUsage: { work: 3, home: 1, ideas: 0 },
    onChange: vi.fn(),
    onCreateTag: vi.fn(),
    onDeleteTag: vi.fn(),
    ...overrides,
  };

  renderWithProviders(<NoteTags {...props} />);

  return { props, input: screen.getByRole("combobox") };
};

describe("NoteTags", () => {
  it("shows suggestions on focus and filters them while typing", async () => {
    const user = userEvent.setup();
    renderTags();

    await user.click(screen.getByRole("combobox"));
    expect(screen.getByRole("listbox")).toBeInTheDocument();

    await user.type(screen.getByRole("combobox"), "hom");

    await waitFor(() => {
      const options = screen.getAllByRole("option");
      expect(options).toHaveLength(1);
      expect(options[0]).toHaveTextContent("home");
    });
  });

  it("commits the highlighted suggestion with ArrowDown and Enter", async () => {
    const user = userEvent.setup();
    const { props, input } = renderTags();

    await user.type(input, "hom");
    await user.keyboard("{ArrowDown}");
    await user.keyboard("{Enter}");

    expect(props.onCreateTag).toHaveBeenCalledWith("home");
    expect(props.onChange).toHaveBeenCalledWith(["home"]);
    expect(input).toHaveValue("");
  });

  it("commits a brand-new tag with Enter when no suggestion matches", async () => {
    const user = userEvent.setup();
    const { props, input } = renderTags();

    await user.type(input, "brandnew");
    await user.keyboard("{Enter}");

    expect(props.onCreateTag).toHaveBeenCalledWith("brandnew");
    expect(props.onChange).toHaveBeenCalledWith(["brandnew"]);
    expect(input).toHaveValue("");
  });

  it("commits the raw input on comma", async () => {
    const user = userEvent.setup();
    const { props, input } = renderTags();

    await user.type(input, "fresh,");

    expect(props.onCreateTag).toHaveBeenCalledWith("fresh");
    expect(props.onChange).toHaveBeenCalledWith(["fresh"]);
    expect(input).toHaveValue("");
  });

  it("removes the last tag when Backspace is pressed on an empty input", async () => {
    const user = userEvent.setup();
    const { props, input } = renderTags({ tags: ["work"] });

    await user.click(input);
    await user.keyboard("{Backspace}");

    expect(props.onChange).toHaveBeenCalledWith([]);
  });

  it("closes the suggestion list with Escape", async () => {
    const user = userEvent.setup();
    const { input } = renderTags();

    await user.click(input);
    expect(screen.getByRole("listbox")).toBeInTheDocument();

    await user.keyboard("{Escape}");

    await waitFor(() =>
      expect(screen.queryByRole("listbox")).not.toBeInTheDocument(),
    );
  });

  it("selects a suggestion with the mouse", async () => {
    const user = userEvent.setup();
    const { props, input } = renderTags();

    await user.click(input);
    await user.click(screen.getByRole("button", { name: /^work/ }));

    expect(props.onChange).toHaveBeenCalledWith(["work"]);
    expect(props.onCreateTag).toHaveBeenCalledWith("work");
  });

  it("does not warn when the suggestion list starts closed", () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});

    try {
      renderTags({ suggestions: [] });

      expect(error).not.toHaveBeenCalled();
    } finally {
      error.mockRestore();
    }
  });

  it("deletes a suggestion without committing it", async () => {
    const user = userEvent.setup();
    const { props, input } = renderTags();

    await user.click(input);
    await user.click(
      screen.getByRole("button", {
        name: i18n.t("tags.deleteTag", { tag: "work" }),
      }),
    );

    expect(props.onDeleteTag).toHaveBeenCalledWith("work");
    expect(props.onChange).not.toHaveBeenCalledWith(["work"]);
  });
});
