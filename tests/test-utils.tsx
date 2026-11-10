import "@/app/i18n";
import { render, type RenderOptions } from "@testing-library/react";
import { MemoryRouter, type InitialEntry } from "react-router";
import { afterEach } from "vitest";
import type { ReactElement } from "react";
import { useNoteStore } from "@/shared/stores/useNoteStore";
import { useSettingsStore } from "@/shared/stores/useSettingsStore";
import { useThemeStore } from "@/shared/stores/useThemeStore";
import { useToastStore } from "@/shared/stores/useToastStore";
import { useUIStore } from "@/shared/stores/useUIStore";

const initialNoteState = useNoteStore.getState();
const initialSettingsState = useSettingsStore.getState();
const initialThemeState = useThemeStore.getState();
const initialToastState = useToastStore.getState();
const initialUIState = useUIStore.getState();

/** Return every Zustand store to its module-load state between tests. */
const resetAppStores = (): void => {
  localStorage.clear();
  useNoteStore.setState(initialNoteState, true);
  useSettingsStore.setState(initialSettingsState, true);
  useThemeStore.setState(initialThemeState, true);
  useToastStore.setState(initialToastState, true);
  useUIStore.setState(initialUIState, true);
};

afterEach(resetAppStores);

/** Render a component with the app's i18n instance already initialised. */
export const renderWithProviders = (
  ui: ReactElement,
  options?: Omit<RenderOptions, "wrapper">,
) => render(ui, options);

interface RouterRenderOptions extends Omit<RenderOptions, "wrapper"> {
  initialEntries?: InitialEntry[];
}

/** Render a component inside a memory router. */
export const renderWithRouter = (
  ui: ReactElement,
  { initialEntries = ["/all"], ...options }: RouterRenderOptions = {},
) =>
  render(
    <MemoryRouter initialEntries={initialEntries}>{ui}</MemoryRouter>,
    options,
  );
