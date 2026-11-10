import { Trans, useTranslation } from "react-i18next";
import { useActionHotkey } from "@/shared/hooks/useActionHotkey";
import type { Note, Notebook } from "@/shared/types";
import { Dialog, DialogTitle } from "@/shared/ui/Dialog";
import { Icon } from "@/shared/ui/Icon";
import { IconButton } from "@/shared/ui/IconButton";

interface MoveNoteModalProps {
  note: Note;
  notebooks: Notebook[];
  onMove: (targetNotebookId: string) => void;
  onClose: () => void;
}

export const MoveNoteModal = ({
  note,
  notebooks,
  onMove,
  onClose,
}: MoveNoteModalProps) => {
  const { t } = useTranslation();

  useActionHotkey("closeModal", onClose, { enableOnFormTags: true });

  const destinations = notebooks.filter(
    (notebook) =>
      notebook.deletedAt === null && notebook.id !== note.notebookId,
  );

  return (
    <Dialog
      contentClassName="modal"
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <IconButton
        type="button"
        icon="close"
        label={t("common.close")}
        onClick={onClose}
      />
      <DialogTitle asChild>
        <h3 className="modal-title text-title-medium">
          <Trans
            i18nKey="move.title"
            values={{ title: note.title || t("common.untitled") }}
            components={{ strong: <strong /> }}
          />
        </h3>
      </DialogTitle>

      {destinations.length === 0 ? (
        <div className="move-note-empty text-body-medium">
          {t("move.noDestinations")}
        </div>
      ) : (
        <ul className="move-note-list custom-scrollbar">
          {destinations.map((notebook) => (
            <li key={notebook.id}>
              <button
                type="button"
                className="move-note-item"
                onClick={() => onMove(notebook.id)}
              >
                <Icon name="folder" />
                <span className="text-label-large">{notebook.name}</span>
                <div className="state-layer" />
              </button>
            </li>
          ))}
        </ul>
      )}

      <div className="modal-footer">
        <button className="btn text" type="button" onClick={onClose}>
          <span className="text-label-large">{t("common.cancel")}</span>
          <div className="state-layer" />
        </button>
      </div>
    </Dialog>
  );
};
