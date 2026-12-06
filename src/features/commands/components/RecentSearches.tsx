import { useTranslation } from "react-i18next";
import { Icon } from "@/shared/ui/Icon";

interface RecentSearchesProps {
  searches: string[];
  onApply: (query: string) => void;
  onRemove: (query: string) => void;
  onClear: () => void;
}

/** The recent-search history shown while the palette input is empty. */
export const RecentSearches = ({
  searches,
  onApply,
  onRemove,
  onClear,
}: RecentSearchesProps) => {
  const { t } = useTranslation();

  return (
    <div className="search-recent command-recent">
      <div className="search-recent-header text-label-large">
        <span>{t("search.recent")}</span>
        <button type="button" className="search-recent-clear" onClick={onClear}>
          {t("search.clearRecent")}
        </button>
      </div>
      <ul className="search-recent-list">
        {searches.map((recent) => (
          <li key={recent} className="search-recent-item">
            <button
              type="button"
              className="search-recent-query"
              onClick={() => onApply(recent)}
            >
              <Icon name="history" />
              <span>{recent}</span>
            </button>
            <button
              type="button"
              className="search-recent-remove"
              aria-label={t("search.removeRecent", { query: recent })}
              title={t("search.removeRecent", { query: recent })}
              onClick={() => onRemove(recent)}
            >
              <Icon name="close" />
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
};
