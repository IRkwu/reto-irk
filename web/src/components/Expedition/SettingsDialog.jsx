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
  webStyles,
} from "../../utils/settings";
import { useNotifications } from "../Notifications";
import ChooserField from "./ChooserField.jsx";
import Dialog from "./Dialog.jsx";
import ExpeditionIcon from "./ExpeditionIcon.jsx";
import IconButton from "./IconButton.jsx";
import OptionGroup from "./OptionGroup.jsx";
import StyleSwatch from "./StyleSwatch.jsx";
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
      <IconButton
        icon="settings"
        size={21}
        label={t("settings.title")}
        onClick={() => setOpen(true)}
      />

      <Dialog open={open} dismissible title={t("settings.title")} onClose={() => setOpen(false)}>
        <div className="preferences" lang={language}>
          <section>
            <h3>{t("settings.appearanceTitle")}</h3>
            <div className="prefRow">
              <span>{t("settings.style")}</span>
              <ChooserField
                label={t("settings.style")}
                items={webStyles}
                selectedId={settings.styleId}
                nameOf={(style) => t(`settings.styles.${style.id}`)}
                renderItem={(style) => (
                  <>
                    <StyleSwatch look={style.id} />
                    <span>{t(`settings.styles.${style.id}`)}</span>
                  </>
                )}
                onChange={(value) => updateSetting("styleId", value)}
              />
            </div>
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
