import { useState, type ComponentType } from "react";
import { useTranslation } from "react-i18next";
import { useActionHotkey } from "@/shared/hooks/useActionHotkey";
import { useUIStore } from "@/shared/stores/useUIStore";
import type { SettingsSection } from "@/shared/types";
import { Dialog, DialogTitle } from "@/shared/ui/Dialog";
import { Icon, type IconName } from "@/shared/ui/Icon";
import { IconButton } from "@/shared/ui/IconButton";
import { SettingsAbout } from "@/features/settings/components/SettingsAbout";
import { SettingsAppearance } from "@/features/settings/components/SettingsAppearance";
import { SettingsData } from "@/features/settings/components/SettingsData";
import { SettingsGeneral } from "@/features/settings/components/SettingsGeneral";
import { SettingsNotifications } from "@/features/settings/components/SettingsNotifications";
import { SettingsShortcuts } from "@/features/settings/components/SettingsShortcuts";

interface Section {
  id: SettingsSection;
  labelKey: `settings.sections.${SettingsSection}`;
  icon: IconName;
  Component: ComponentType;
}

const SECTIONS: Section[] = [
  {
    id: "general",
    labelKey: "settings.sections.general",
    icon: "tune",
    Component: SettingsGeneral,
  },
  {
    id: "appearance",
    labelKey: "settings.sections.appearance",
    icon: "palette",
    Component: SettingsAppearance,
  },
  {
    id: "shortcuts",
    labelKey: "settings.sections.shortcuts",
    icon: "keyboard",
    Component: SettingsShortcuts,
  },
  {
    id: "notifications",
    labelKey: "settings.sections.notifications",
    icon: "notifications",
    Component: SettingsNotifications,
  },
  {
    id: "data",
    labelKey: "settings.sections.data",
    icon: "database",
    Component: SettingsData,
  },
  {
    id: "about",
    labelKey: "settings.sections.about",
    icon: "info",
    Component: SettingsAbout,
  },
];

interface SettingsModalProps {
  onClose: () => void;
}

export const SettingsModal = ({ onClose }: SettingsModalProps) => {
  const { t } = useTranslation();
  const activeSection = useUIStore((state) => state.settingsSection);
  const setSettingsSection = useUIStore((state) => state.setSettingsSection);
  const [mobilePane, setMobilePane] = useState<"list" | "content">("list");
  const isShortcutHelpOpen = useUIStore((state) => state.isShortcutHelpOpen);

  useActionHotkey("closeModal", onClose, {
    enabled: !isShortcutHelpOpen,
    enableOnFormTags: true,
  });

  const active = SECTIONS.find((section) => section.id === activeSection);
  const ActiveSection = active?.Component ?? SettingsGeneral;

  const selectSection = (sectionId: SettingsSection) => {
    setSettingsSection(sectionId);
    setMobilePane("content");
  };

  return (
    <Dialog
      contentClassName="modal settings-modal"
      contentProps={{ "data-mobile-pane": mobilePane }}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <div className="settings-sidebar">
        <div className="settings-sidebar-header">
          <Icon name="settings" />
          <DialogTitle asChild>
            <h2 className="text-title-medium">{t("settings.title")}</h2>
          </DialogTitle>
        </div>

        <nav className="settings-nav" aria-label={t("settings.sectionsAria")}>
          {SECTIONS.map((section) => (
            <button
              key={section.id}
              type="button"
              className={`settings-nav-item${
                activeSection === section.id ? " active" : ""
              }`}
              aria-current={activeSection === section.id ? "page" : undefined}
              onClick={() => selectSection(section.id)}
            >
              <Icon name={section.icon} />
              <span className="text-label-large">{t(section.labelKey)}</span>
              <div className="state-layer" />
            </button>
          ))}
        </nav>
      </div>

      <div className="settings-main">
        <div className="settings-main-header">
          <IconButton
            icon="arrow_back"
            label={t("settings.back")}
            className="settings-back-btn"
            onClick={() => setMobilePane("list")}
          />
          <h2 className="text-title-medium">
            {active ? t(active.labelKey) : ""}
          </h2>
          <IconButton
            icon="close"
            label={t("settings.close")}
            className="settings-close-btn"
            onClick={onClose}
          />
        </div>

        <div className="settings-content custom-scrollbar">
          <ActiveSection />
        </div>
      </div>
    </Dialog>
  );
};
