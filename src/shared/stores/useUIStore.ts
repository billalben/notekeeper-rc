import { create } from "zustand";
import type { NoteSeed } from "@/shared/lib/pwa";

/**
 * Ephemeral UI state that is not part of the URL. Views, overlays, note
 * selection, tag filters, and the new-note draft all live in the route.
 */
interface UIStore {
  isAddingNotebook: boolean;
  startAddingNotebook: () => void;
  stopAddingNotebook: () => void;
  isTourOpen: boolean;
  openTour: () => void;
  closeTour: () => void;
  isRecordingShortcut: boolean;
  setRecordingShortcut: (recording: boolean) => void;
  /** Initial title/body for a create-note draft (share target). */
  newNoteSeed: NoteSeed | null;
  setNewNoteSeed: (seed: NoteSeed | null) => void;
  clearNewNoteSeed: () => void;
}

export const useUIStore = create<UIStore>((set) => ({
  isAddingNotebook: false,
  startAddingNotebook: () => set({ isAddingNotebook: true }),
  stopAddingNotebook: () => set({ isAddingNotebook: false }),
  isTourOpen: false,
  openTour: () => set({ isTourOpen: true }),
  closeTour: () => set({ isTourOpen: false }),
  isRecordingShortcut: false,
  setRecordingShortcut: (recording) => set({ isRecordingShortcut: recording }),
  newNoteSeed: null,
  setNewNoteSeed: (seed) => set({ newNoteSeed: seed }),
  clearNewNoteSeed: () => set({ newNoteSeed: null }),
}));
