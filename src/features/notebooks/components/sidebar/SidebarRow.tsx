import { clsx } from "clsx";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Icon, type IconName } from "@/shared/ui/Icon";

interface SidebarRowProps {
  icon: IconName;
  label: string;
  count?: number;
  selected?: boolean;
  dimmed?: boolean;
  onClick: () => void;
  trailing?: ReactNode;
}

/**
 * Compact, single-selectable navigation row shared by Quick access and the
 * "More" group: icon, ellipsised label, and an optional count on the right.
 */
export const SidebarRow = ({
  icon,
  label,
  count,
  selected = false,
  dimmed = false,
  onClick,
  trailing,
}: SidebarRowProps) => {
  const { t } = useTranslation();

  return (
    <button
      type="button"
      className={clsx(
        "sidebar-row",
        selected && "is-selected",
        dimmed && "is-dimmed",
      )}
      aria-current={selected ? "page" : undefined}
      title={label}
      onClick={onClick}
      data-sidebar-nav-item
    >
      <Icon name={icon} className="sidebar-row-icon" />
      <span className="text text-label-large sidebar-row-label">{label}</span>
      {trailing}
      {count !== undefined && (
        <span
          className="sidebar-row-count text-label-small"
          aria-label={t("sidebar.noteCount", { count })}
        >
          {count}
        </span>
      )}
      <div className="state-layer" />
    </button>
  );
};
