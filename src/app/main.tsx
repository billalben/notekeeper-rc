import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { RouterProvider } from "react-router/dom";
import "@fontsource-variable/kumbh-sans";
import "@fontsource-variable/noto-sans-arabic";
import "@/styles/index.css";
import "./i18n";
import i18n, { loadLanguage } from "@/app/i18n";
import { ErrorBoundary } from "./ErrorBoundary";
import { captureLaunchIntent } from "@/shared/lib/launchIntent";
import { redirectLegacyHash } from "./router/legacyHash";
import { createAppRouter } from "./router/routes";
import { setupPWA } from "./pwa";
import { useSettingsStore } from "@/shared/stores/useSettingsStore";

// Must run before the router reads `location`, which would otherwise drop
// `/share` payloads and `?action=…` shortcut params or lose legacy `#/` links.
captureLaunchIntent();
redirectLegacyHash();

const router = createAppRouter();

const initialLanguage = useSettingsStore.getState().language;
void loadLanguage(initialLanguage).then(() => {
  void i18n.changeLanguage(initialLanguage);
});

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <ErrorBoundary>
      <RouterProvider router={router} />
    </ErrorBoundary>
  </StrictMode>,
);

setupPWA();
