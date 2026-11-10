import { FloatingPortal } from "@floating-ui/react";
import type { CSSProperties, HTMLProps } from "react";

interface TooltipProps {
  label: string;
  open: boolean;
  floatingStyles: CSSProperties;
  floatingRef: (node: HTMLElement | null) => void;
  floatingProps: HTMLProps<HTMLElement>;
}

/** Floating label rendered through a portal so overflow containers never clip it. */
export const Tooltip = ({
  label,
  open,
  floatingStyles,
  floatingRef,
  floatingProps,
}: TooltipProps) => {
  if (!open) return null;

  return (
    <FloatingPortal>
      <span
        {...floatingProps}
        ref={floatingRef}
        className="tooltip text-body-small"
        style={floatingStyles}
      >
        {label}
      </span>
    </FloatingPortal>
  );
};
