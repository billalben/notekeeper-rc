import { clsx } from "clsx";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router";
import { Icon } from "@/shared/ui/Icon";
import { useSettingsStore } from "@/shared/stores/useSettingsStore";
import { basePath } from "@/shared/lib/workspacePaths";
import type { BaseView } from "@/shared/types/route";
import { SidebarRow } from "./SidebarRow";
import { SidebarSection } from "./SidebarSection";

interface MoreSectionProps {
  base: BaseView;
  trashedCount: number;
  archivedCount: number;
  onNavigate: () => void;
}

export const MoreSection = ({
  base,
  trashedCount,
  archivedCount,
  onNavigate,
}: MoreSectionProps) => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const moreCollapsed = useSettingsStore(
    (state) => state.sidebar.moreCollapsed,
  );
  const setSidebarSettings = useSettingsStore(
    (state) => state.setSidebarSettings,
  );

  const open = (target: BaseView) => () => {
    navigate(basePath(target));
    onNavigate();
  };

  const indicators = (
    <>
      <Icon
        name="insights"
        className={clsx("sidebar-indicator", base === "stats" && "is-selected")}
        title={t("sidebar.statistics")}
        decorative
        filled={base === "stats"}
      />
      <Icon
        name="archive"
        className={clsx(
          "sidebar-indicator",
          base === "archive" && "is-selected",
        )}
        title={t("sidebar.archive")}
        decorative
        filled={base === "archive"}
      />
      <Icon
        name="delete"
        className={clsx("sidebar-indicator", base === "trash" && "is-selected")}
        title={t("sidebar.trash")}
        decorative
        filled={base === "trash"}
      />
    </>
  );

  return (
    <SidebarSection
      id="sidebar-more"
      title={t("sidebar.more")}
      collapsed={moreCollapsed}
      onToggle={() => setSidebarSettings({ moreCollapsed: !moreCollapsed })}
      className="sidebar-more"
      collapsedIndicators={indicators}
    >
      <SidebarRow
        icon="insights"
        label={t("sidebar.statistics")}
        selected={base === "stats"}
        onClick={open("stats")}
      />
      <SidebarRow
        icon="archive"
        label={t("sidebar.archive")}
        count={archivedCount}
        selected={base === "archive"}
        onClick={open("archive")}
      />
      <SidebarRow
        icon="delete"
        label={t("sidebar.trash")}
        count={trashedCount}
        selected={base === "trash"}
        onClick={open("trash")}
      />
    </SidebarSection>
  );
};
