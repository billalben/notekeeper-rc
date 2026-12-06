import { clsx } from "clsx";
import type { ReactNode } from "react";
import { Trans, useTranslation } from "react-i18next";
import { useActionHotkey } from "@/shared/hooks/useActionHotkey";
import { Button } from "./Button";
import { Dialog, DialogDescription, DialogTitle } from "./Dialog";

interface ConfirmModalProps {
  title?: string;
  heading?: ReactNode;
  description?: string;
  confirmLabel?: string;
  stacked?: boolean;
  onConfirm: (isConfirm: boolean) => void;
}

export const ConfirmModal = ({
  title,
  heading,
  description,
  confirmLabel,
  stacked = false,
  onConfirm,
}: ConfirmModalProps) => {
  const { t } = useTranslation();

  useActionHotkey("closeModal", () => onConfirm(false), {
    enableOnFormTags: true,
  });

  return (
    <Dialog
      contentClassName={clsx("modal", stacked && "modal-stacked")}
      overlayClassName={clsx(
        "overlay modal-overlay",
        stacked && "modal-stacked",
      )}
      onOpenChange={(open) => {
        if (!open) onConfirm(false);
      }}
    >
      <DialogTitle asChild>
        <h3 className="modal-title text-title-medium">
          {heading ?? (
            <Trans
              i18nKey="confirm.deleteQuestion"
              values={{ title: title ?? "" }}
              components={{ strong: <strong /> }}
            />
          )}
        </h3>
      </DialogTitle>
      {description && (
        <DialogDescription asChild>
          <p className="modal-description text-body-medium">{description}</p>
        </DialogDescription>
      )}
      <div className="modal-footer">
        <Button onClick={() => onConfirm(false)}>{t("common.cancel")}</Button>
        <Button variant="fill" onClick={() => onConfirm(true)}>
          {confirmLabel ?? t("confirm.delete")}
        </Button>
      </div>
    </Dialog>
  );
};
