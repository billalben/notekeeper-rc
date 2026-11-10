import { useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";
import { measureStorageUsage } from "@/features/statistics/lib/storageUsage";
import { useWorkspaceNavigation } from "@/shared/hooks/useWorkspaceNavigation";
import { isStorageUsageWarning } from "@/shared/lib/storage";
import { useNoteStore } from "@/shared/stores/useNoteStore";
import { useSettingsStore } from "@/shared/stores/useSettingsStore";
import { toast } from "@/shared/stores/useToastStore";

const SAMPLE_INTERVAL_MS = 60_000;
const CHANGE_DEBOUNCE_MS = 3_000;

/**
 * Warn before a write fails. Storage is sampled on a timer and after store
 * changes rather than on every render, so large libraries stay cheap.
 */
export const useStorageWarning = () => {
  const { t } = useTranslation();
  const hasWarned = useRef(false);
  const { openSettings } = useWorkspaceNavigation();
  const openSettingsRef = useRef(openSettings);

  useEffect(() => {
    openSettingsRef.current = openSettings;
  }, [openSettings]);

  useEffect(() => {
    let cancelled = false;
    let isSampling = false;
    let debounceId: number | undefined;

    const sample = async () => {
      if (isSampling) return;
      isSampling = true;

      try {
        const { supported, percent } = await measureStorageUsage();
        if (cancelled || !supported) return;

        if (!isStorageUsageWarning(percent)) {
          hasWarned.current = false;
          return;
        }
        if (hasWarned.current) return;

        hasWarned.current = true;
        toast.error(t("toasts.storageAlmostFull"), {
          description: t("toasts.storageAlmostFullDesc"),
          action: {
            label: t("toasts.storageAlmostFullAction"),
            onClick: () => openSettingsRef.current("data"),
          },
        });
      } finally {
        isSampling = false;
      }
    };

    const scheduleSample = () => {
      window.clearTimeout(debounceId);
      debounceId = window.setTimeout(() => void sample(), CHANGE_DEBOUNCE_MS);
    };

    void sample();

    const intervalId = window.setInterval(
      () => void sample(),
      SAMPLE_INTERVAL_MS,
    );
    const unsubscribeNotes = useNoteStore.subscribe(scheduleSample);
    const unsubscribeSettings = useSettingsStore.subscribe(scheduleSample);

    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") void sample();
    };
    const handleFocus = () => void sample();

    document.addEventListener("visibilitychange", handleVisibilityChange);
    window.addEventListener("focus", handleFocus);

    return () => {
      cancelled = true;
      window.clearTimeout(debounceId);
      window.clearInterval(intervalId);
      unsubscribeNotes();
      unsubscribeSettings();
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener("focus", handleFocus);
    };
  }, [t]);
};
