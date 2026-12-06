import { clsx } from "clsx";
import type { ButtonHTMLAttributes, ReactNode } from "react";
import { Icon, type IconName } from "./Icon";
import { Tooltip } from "./Tooltip";
import { useTooltip } from "./useTooltip";

interface IconButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  icon?: IconName;
  size?: "small" | "large";
  tooltip?: string;
  label?: string;
  children?: ReactNode;
}

export const IconButton = ({
  icon,
  size = "large",
  tooltip,
  label,
  children,
  className,
  ...rest
}: IconButtonProps) => {
  const {
    open,
    setReference,
    setFloating,
    floatingStyles,
    getReferenceProps,
    getFloatingProps,
  } = useTooltip(tooltip);

  return (
    <>
      <button
        ref={setReference}
        className={clsx("icon-btn", size, className)}
        aria-label={label ?? tooltip}
        {...getReferenceProps(rest)}
      >
        {children ?? (icon ? <Icon name={icon} /> : null)}
        <div className="state-layer" />
      </button>
      {tooltip && (
        <Tooltip
          label={tooltip}
          open={open}
          floatingStyles={floatingStyles}
          floatingRef={setFloating}
          floatingProps={getFloatingProps()}
        />
      )}
    </>
  );
};
