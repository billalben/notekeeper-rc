import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router";
import { basePath } from "@/shared/lib/workspacePaths";
import { Icon } from "@/shared/ui/Icon";
import { formatNumber } from "../lib/format";
import { StatCard } from "./StatCard";

interface PinnedFavoritesCardProps {
  pinnedCount: number;
  favoriteCount: number;
}

export const PinnedFavoritesCard = ({
  pinnedCount,
  favoriteCount,
}: PinnedFavoritesCardProps) => {
  const { t, i18n } = useTranslation();
  const locale = i18n.language;
  const navigate = useNavigate();

  return (
    <StatCard span={5} title={t("stats.pinnedAndFavorites")}>
      <button
        type="button"
        className="stats-link-row"
        onClick={() => navigate(basePath("pinned"))}
      >
        <Icon name="push_pin" className="stats-link-icon" />
        <span className="stats-link-count text-title-medium">
          {formatNumber(pinnedCount, locale)}
        </span>
        <span className="stats-link-label text-body-medium">
          {t("stats.pinnedNotes")}
        </span>
        <Icon name="arrow_forward" className="stats-link-arrow" />
      </button>

      <button
        type="button"
        className="stats-link-row"
        onClick={() => navigate(basePath("favorites"))}
      >
        <Icon name="star" className="stats-link-icon" />
        <span className="stats-link-count text-title-medium">
          {formatNumber(favoriteCount, locale)}
        </span>
        <span className="stats-link-label text-body-medium">
          {t("stats.favorites")}
        </span>
        <Icon name="arrow_forward" className="stats-link-arrow" />
      </button>
    </StatCard>
  );
};
