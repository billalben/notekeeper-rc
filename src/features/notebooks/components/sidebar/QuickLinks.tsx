import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router";
import { basePath } from "@/shared/lib/workspacePaths";
import type { BaseView } from "@/shared/types/route";
import { SidebarRow } from "./SidebarRow";

interface QuickLinksProps {
  base: BaseView;
  totalNotes: number;
  pinnedCount: number;
  favoriteCount: number;
  recentCount: number;
  onNavigate: () => void;
}

export const QuickLinks = ({
  base,
  totalNotes,
  pinnedCount,
  favoriteCount,
  recentCount,
  onNavigate,
}: QuickLinksProps) => {
  const { t } = useTranslation();
  const navigate = useNavigate();

  const open = (target: BaseView) => () => {
    navigate(basePath(target));
    onNavigate();
  };

  return (
    <div className="sidebar-quick">
      <SidebarRow
        icon="note_stack"
        label={t("sidebar.allNotes")}
        count={totalNotes}
        selected={base === "all"}
        onClick={open("all")}
      />
      <SidebarRow
        icon="push_pin"
        label={t("sidebar.pinned")}
        count={pinnedCount}
        selected={base === "pinned"}
        onClick={open("pinned")}
      />
      <SidebarRow
        icon="star"
        label={t("sidebar.favorites")}
        count={favoriteCount}
        selected={base === "favorites"}
        onClick={open("favorites")}
      />
      <SidebarRow
        icon="history"
        label={t("sidebar.recent")}
        count={recentCount}
        selected={base === "recent"}
        onClick={open("recent")}
      />
    </div>
  );
};
