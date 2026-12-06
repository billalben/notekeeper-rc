import { useTranslation } from "react-i18next";
import { Icon } from "@/shared/ui/Icon";

interface NoteConflictBannerProps {
  onReload: () => void;
  onKeepMine: () => void;
}

/** Shown when another tab saved this note while it had unsaved local edits. */
export const NoteConflictBanner = ({
  onReload,
  onKeepMine,
}: NoteConflictBannerProps) => {
  const { t } = useTranslation();

  return (
    <div className="note-conflict" role="alert">
      <Icon name="sync_problem" />
      <div className="note-conflict-text">
        <span className="text-label-large">{t("editor.conflictTitle")}</span>
        <span className="text-body-small">
          {t("editor.conflictDescription")}
        </span>
      </div>
      <div className="note-conflict-actions">
        <button type="button" className="note-btn is-ghost" onClick={onReload}>
          {t("editor.conflictReload")}
        </button>
        <button
          type="button"
          className="note-btn is-primary"
          onClick={onKeepMine}
        >
          {t("editor.conflictKeepMine")}
        </button>
      </div>
    </div>
  );
};
