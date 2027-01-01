import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import { NotificationProvider } from "./components/Notifications";
import { AuthProvider } from "./context/AuthContext";
import { I18nProvider } from "./i18n";
import { applyStoredSettings } from "./utils/settings";
import "./styles/app.css";
import "./styles/themes.css";
import "./styles/expedition.css";
import "./styles/overlay.css";
import "./styles/obsConfig.css";
import "./styles/looks/shared.css";
import "./styles/looks/tek.css";
import "./styles/looks/scoreboard.css";
import "./styles/looks/primitive.css";
import "./styles/looks/swatch.css";

applyStoredSettings();

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <I18nProvider>
      <NotificationProvider>
        <AuthProvider>
          <App />
        </AuthProvider>
      </NotificationProvider>
    </I18nProvider>
  </React.StrictMode>
);
