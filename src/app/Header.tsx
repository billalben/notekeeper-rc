import { clsx } from "clsx";
import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useWorkspaceNavigation } from "@/shared/hooks/useWorkspaceNavigation";
import { useSettingsStore } from "@/shared/stores/useSettingsStore";
import { useThemeStore } from "@/shared/stores/useThemeStore";
import { formatChord } from "@/shared/lib/shortcuts";
import { IconButton } from "@/shared/ui/IconButton";

interface HeaderProps {
  isSettingsOpen: boolean;
  onOpenSidebar: () => void;
}

const greetingKey = (hour: number) =>
  hour < 5
    ? "night"
    : hour < 12
      ? "morning"
      : hour < 15
        ? "noon"
        : hour < 17
          ? "afternoon"
          : hour < 20
            ? "evening"
            : "night";

export const Header = ({ isSettingsOpen, onOpenSidebar }: HeaderProps) => {
  const { t, i18n } = useTranslation();
  const { openSettings, openSearch, openShortcuts } = useWorkspaceNavigation();
  const theme = useThemeStore((state) => state.theme);
  const toggleTheme = useThemeStore((state) => state.toggleTheme);
  const searchChord = useSettingsStore((state) => state.shortcuts.openSearch);
  const helpChord = useSettingsStore((state) => state.shortcuts.shortcutHelp);
  const showSearch = useSettingsStore((state) => state.header.showSearch);
  const showShortcuts = useSettingsStore((state) => state.header.showShortcuts);
  const showTheme = useSettingsStore((state) => state.header.showTheme);

  const greeting = useMemo(
    () => t(`header.greeting.${greetingKey(new Date().getHours())}`),
    [t],
  );
  const date = useMemo(
    () =>
      new Intl.DateTimeFormat(i18n.language, {
        weekday: "short",
        month: "short",
        day: "numeric",
        year: "numeric",
      }).format(new Date()),
    [i18n.language],
  );

  const isDark = theme === "dark";
  const themeLabel = isDark
    ? t("header.switchToLight")
    : t("header.switchToDark");

  return (
    <div className="header">
      <div className="wrapper">
        <p className="title text-title-large" data-greeting>
          {greeting}
        </p>
        <span className="text text-body-medium" data-current-date>
          {date}
        </span>
      </div>

      {showSearch && (
        <IconButton
          icon="search"
          tooltip={t("header.searchNotesTooltip", {
            chord: formatChord(searchChord),
          })}
          label={t("header.searchNotes")}
          className="search-btn"
          data-tour="search"
          onClick={() => openSearch()}
        />
      )}

      {showShortcuts && (
        <IconButton
          icon="keyboard"
          tooltip={t("header.keyboardShortcutsTooltip", {
            chord: formatChord(helpChord),
          })}
          label={t("header.keyboardShortcuts")}
          className="shortcut-help-btn"
          data-tour="shortcuts"
          onClick={() => openShortcuts()}
        />
      )}

      {showTheme && (
        <IconButton
          icon={isDark ? "light_mode" : "dark_mode"}
          tooltip={themeLabel}
          label={themeLabel}
          className={clsx("theme-btn", isDark && "is-rotated")}
          data-tour="theme"
          onClick={toggleTheme}
        />
      )}

      <IconButton
        icon="settings"
        tooltip={t("header.openSettings")}
        label={t("header.openSettings")}
        className={clsx("settings-btn", isSettingsOpen && "is-rotated")}
        data-tour="settings"
        onClick={() => openSettings()}
      />

      <IconButton
        icon="menu"
        label={t("header.openMenu")}
        className="menu-btn"
        onClick={onOpenSidebar}
      />
    </div>
  );
};
