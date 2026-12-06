import { clsx } from "clsx";
import { useCallback, useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import type { ToastType } from "@/shared/types";
import { useSettingsStore } from "@/shared/stores/useSettingsStore";
import type { ToastItem } from "@/shared/stores/useToastStore";
import { Icon, type IconName } from "@/shared/ui/Icon";
import { IconButton } from "@/shared/ui/IconButton";

const EXIT_DURATION = 200;

const TYPE_ICONS: Record<ToastType, IconName> = {
  success: "check_circle",
  error: "error",
  info: "info",
};

interface ToastProps {
  toast: ToastItem;
  onDismiss: (id: string) => void;
}

export const Toast = ({ toast, onDismiss }: ToastProps) => {
  const { t } = useTranslation();
  const defaultDuration = useSettingsStore((state) => state.toasts.duration);
  const showCloseButton = useSettingsStore(
    (state) => state.toasts.showCloseButton,
  );

  const duration = toast.duration ?? defaultDuration;

  const [exiting, setExiting] = useState(false);
  const [paused, setPaused] = useState(false);
  const exitingRef = useRef(false);
  const remainingRef = useRef(duration);
  const startedAtRef = useRef(0);

  const requestDismiss = useCallback(() => {
    if (exitingRef.current) return;
    exitingRef.current = true;
    setExiting(true);
    window.setTimeout(() => onDismiss(toast.id), EXIT_DURATION);
  }, [onDismiss, toast.id]);

  useEffect(() => {
    if (paused || exiting) return;

    startedAtRef.current = Date.now();
    const timer = window.setTimeout(requestDismiss, remainingRef.current);

    return () => {
      window.clearTimeout(timer);
      remainingRef.current -= Date.now() - startedAtRef.current;
    };
  }, [paused, exiting, requestDismiss]);

  const actions = toast.actions ?? (toast.action ? [toast.action] : []);

  const handleAction = (action: NonNullable<typeof toast.action>) => {
    action.onClick();
    requestDismiss();
  };

  return (
    <div
      role={toast.type === "error" ? "alert" : "status"}
      className={clsx("toast", toast.type, exiting && "exiting")}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      <Icon name={TYPE_ICONS[toast.type]} className="toast-icon" />

      <div className="toast-content">
        <div className="toast-body">
          <p className="toast-message text-body-medium">{toast.message}</p>
          {toast.description && (
            <p className="toast-description text-body-small">
              {toast.description}
            </p>
          )}
        </div>

        {actions.length > 0 && (
          <div className="toast-actions">
            {actions.map((action, index) => (
              <button
                key={`${action.label}-${index}`}
                type="button"
                className="toast-action text-label-large"
                onClick={() => handleAction(action)}
              >
                {action.label}
                <div className="state-layer" />
              </button>
            ))}
          </div>
        )}
      </div>

      {showCloseButton && (
        <IconButton
          icon="close"
          size="small"
          label={t("common.dismissNotification")}
          className="toast-close"
          onClick={requestDismiss}
        />
      )}
    </div>
  );
};
