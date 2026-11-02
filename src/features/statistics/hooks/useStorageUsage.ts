import { useEffect, useState } from "react";
import { useNoteStore } from "@/shared/stores/useNoteStore";
import { useSettingsStore } from "@/shared/stores/useSettingsStore";
import { useThemeStore } from "@/shared/stores/useThemeStore";
import {
  measureStorageUsage,
  snapshotStorageUsage,
  type StorageUsage,
} from "../lib/storageUsage";

export type { StorageUsage };

export const useStorageUsage = (): StorageUsage => {
  const notebooks = useNoteStore((state) => state.notebooks);
  const tags = useNoteStore((state) => state.tags);
  const activeNotebookId = useNoteStore((state) => state.activeNotebookId);
  const revisions = useNoteStore((state) => state.revisions);
  const settings = useSettingsStore((state) => state);
  const theme = useThemeStore((state) => state.theme);
  const [usage, setUsage] = useState<StorageUsage>(snapshotStorageUsage);

  useEffect(() => {
    let cancelled = false;

    void measureStorageUsage().then((next) => {
      if (!cancelled) setUsage(next);
    });

    return () => {
      cancelled = true;
    };
  }, [notebooks, tags, activeNotebookId, revisions, settings, theme]);

  return usage;
};
