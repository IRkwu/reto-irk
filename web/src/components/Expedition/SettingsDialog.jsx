import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { languageOptions, useI18n } from "../../i18n";
import {
  buttonLabelOptions,
  defaultSettings,
  densityOptions,
  getStoredSettings,
  modeOptions,
  resetStoredSettings,
  themePresets,
  updateStoredSettings,
} from "../../utils/settings";
import { useNotifications } from "../Notifications";
import ChooserField from "./ChooserField.jsx";
import Dialog from "./Dialog.jsx";
import ExpeditionIcon from "./ExpeditionIcon.jsx";
import OptionGroup from "./OptionGroup.jsx";
import Switch from "./Switch.jsx";
import ThemeSwatch from "./ThemeSwatch.jsx";

export default function SettingsDialog() {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const { language, setLanguage, t } = useI18n();
  const { success } = useNotifications();
  const [open, setOpen] = useState(false);
  const [settings, setSettings] = useState(() => getStoredSettings());
  const isDefault = Object.entries(defaultSettings).every(([key, value]) => settings[key] === value);

  function updateSetting(key, value) {
    setSettings(updateStoredSettings({ [key]: value }));
  }

  function resetSettings(event) {
    event.currentTarget.closest("dialog").querySelector(".dialogHead button").focus({ preventScroll: true });
    setSettings(resetStoredSettings());
    success(t("settings.resetNotice"));
  }

  function openObsConfig() {
    setOpen(false);
    if (pathname !== "/obs/config") {
      navigate("/obs/config", { state: { from: pathname } });
    }
  }

  function translatedChoices(options) {
    return options.map(({ id }) => ({
      id,
      content: t(`settings.choices.${id === "icons-only" ? "iconsOnly" : id}`),
    }));
  }

  return (
    <>
      <button
        type="button"
        className="square"
        title={t("settings.title")}
        aria-label={t("settings.title")}
        onClick={() => setOpen(true)}
      >
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          width="21"
          height="21"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
        >
          <path d="M3 7h4m5 0h9M3 17h9m5 0h4" />
          <circle cx="9.5" cy="7" r="2.5" />
          <circle cx="14.5" cy="17" r="2.5" />
        </svg>
      </button>

      <Dialog open={open} dismissible title={t("settings.title")} onClose={() => setOpen(false)}>
        <div className="preferences" lang={language}>
          <section>
            <h3>{t("settings.appearanceTitle")}</h3>
            <div className="prefRow">
              <span>{t("settings.theme")}</span>
              <ChooserField
                label={t("settings.theme")}
                items={themePresets}
                selectedId={settings.themeId}
                nameOf={(theme) => t(`settings.themes.${theme.id}`)}
                renderItem={(theme) => (
                  <>
                    <ThemeSwatch theme={theme.id} />
                    <span>{t(`settings.themes.${theme.id}`)}</span>
                  </>
                )}
                onChange={(value) => updateSetting("themeId", value)}
              />
            </div>
            <OptionRow
              label={t("settings.mode")}
              options={translatedChoices(modeOptions)}
              value={settings.modeId}
              onChange={(value) => updateSetting("modeId", value)}
            />
          </section>

          <section>
            <h3>{t("settings.interfaceTitle")}</h3>
            <OptionRow
              label={t("settings.language")}
              options={languageOptions.map(({ id, name }) => ({ id, content: name }))}
              value={language}
              onChange={setLanguage}
            />
            <OptionRow
              label={t("settings.density")}
              options={translatedChoices(densityOptions)}
              value={settings.density}
              onChange={(value) => updateSetting("density", value)}
            />
            <OptionRow
              label={t("settings.buttonLabels")}
              options={translatedChoices(buttonLabelOptions)}
              value={settings.buttonLabels}
              onChange={(value) => updateSetting("buttonLabels", value)}
            />
          </section>

          <section>
            <h3>{t("settings.behaviorTitle")}</h3>
            <Switch
              checked={settings.rememberPageFilters}
              onChange={(value) => updateSetting("rememberPageFilters", value)}
            >
              {t("settings.rememberFilters")}
            </Switch>
            <Switch
              checked={settings.confirmDangerousActions}
              onChange={(value) => updateSetting("confirmDangerousActions", value)}
            >
              {t("settings.confirmDangerous")}
            </Switch>
          </section>

          <section className="prefLinks">
            <button type="button" onClick={openObsConfig}>
              <ExpeditionIcon name="obs" />
              {t("settings.configureObs")}
              <ExpeditionIcon name="go" />
            </button>
            <button type="button" data-restore disabled={isDefault} onClick={resetSettings}>
              <ExpeditionIcon name="reset" />
              {t("settings.resetButton")}
            </button>
          </section>
        </div>
      </Dialog>
    </>
  );
}

function OptionRow({ label, options, value, onChange }) {
  return (
    <div className="prefRow">
      <span>{label}</span>
      <OptionGroup
        className="prefOptions"
        label={label}
        options={options}
        value={value}
        onChange={onChange}
      />
    </div>
  );
}
