import * as DialogPrimitive from "@radix-ui/react-dialog";
import { useEffect, useRef, type ComponentProps, type ReactNode } from "react";
import { useSettingsStore } from "@/shared/stores/useSettingsStore";

type DialogContentProps = Omit<
  ComponentProps<typeof DialogPrimitive.Content>,
  "children" | "className"
> &
  Record<`data-${string}`, string | undefined>;

interface DialogProps {
  children: ReactNode;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  contentClassName?: string;
  overlayClassName?: string;
  showOverlay?: boolean;
  /** Defaults to the user's "close on backdrop click" setting. */
  dismissOnBackdropClick?: boolean;
  contentProps?: DialogContentProps;
}

/**
 * Shared Radix dialog shell: portal, scrim, focus trap, scroll lock, stacking
 * and focus restore. Escape is deliberately cancelled here so the rebindable
 * `closeModal` action stays the single source of truth.
 */
export const Dialog = ({
  children,
  open = true,
  onOpenChange,
  contentClassName,
  overlayClassName = "overlay modal-overlay",
  showOverlay = true,
  dismissOnBackdropClick,
  contentProps,
}: DialogProps) => {
  const closeOnBackdropClick = useSettingsStore(
    (state) => state.editor.closeModalOnBackdropClick,
  );
  const allowBackdropClick = dismissOnBackdropClick ?? closeOnBackdropClick;
  const { onEscapeKeyDown, onPointerDownOutside, ...rest } = contentProps ?? {};

  // Capture during render, before Radix moves focus into the content. When the
  // rebindable closeModal hotkey unmounts the dialog directly, Radix never sees
  // an `open` transition, so restore focus here instead.
  const restoreRef = useRef<HTMLElement | null>(
    typeof document === "undefined"
      ? null
      : (document.activeElement as HTMLElement | null),
  );

  useEffect(
    () => () => {
      if (document.activeElement !== document.body) return;
      restoreRef.current?.focus?.();
    },
    [],
  );

  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <DialogPrimitive.Portal>
        {showOverlay && (
          <DialogPrimitive.Overlay className={overlayClassName} />
        )}
        <DialogPrimitive.Content
          className={contentClassName}
          {...rest}
          onEscapeKeyDown={(event) => {
            onEscapeKeyDown?.(event);
            event.preventDefault();
          }}
          onPointerDownOutside={(event) => {
            onPointerDownOutside?.(event);
            if (!allowBackdropClick) event.preventDefault();
          }}
        >
          {children}
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
};

export const DialogTitle = DialogPrimitive.Title;

export const DialogDescription = DialogPrimitive.Description;
