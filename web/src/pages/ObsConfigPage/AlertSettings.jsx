import Checkbox from "../../components/Expedition/Checkbox.jsx";
import ExpeditionIcon from "../../components/Expedition/ExpeditionIcon.jsx";
import Stepper from "../../components/Expedition/Stepper.jsx";
import Switch from "../../components/Expedition/Switch.jsx";
import { useI18n } from "../../i18n";
import { ALERT_KINDS, stepValue, wordsAlign } from "../../utils/overlayLayout.js";
import { AlignPhoto } from "./BlockOwnSettings.jsx";
import ObsChoice from "./ObsChoice.jsx";
import { RELOCATE, THREE_SIDES, textOptions } from "./obsOptions.js";

const ANIMATIONS = { slide: "slide", grow: "grow", flip: "flip", fade: "fade" };
const ENTRIES = { left: "left", right: "right", top: "top", bottom: "bottom" };
const STRIPES = { left: "shortLeft", right: "shortRight", top: "top", bottom: "bottom", none: "none" };
const NEWEST = { first: "first", last: "lastPlace" };

export default function AlertSettings({ layout, onChange, onOpenSounds }) {
  const { t } = useI18n();
  const own = layout.blocks.alerts;

  return (
    <>
      <ObsChoice
        label={t("obsConfig.animation")}
        options={textOptions(t, ANIMATIONS)}
        value={own.animation}
        onChange={(animation) => onChange({ animation }, RELOCATE)}
      />
      {own.animation === "slide" ? (
        <ObsChoice
          label={t("obsConfig.enterFrom")}
          options={textOptions(t, ENTRIES)}
          value={own.enterFrom}
          onChange={(enterFrom) => onChange({ enterFrom }, RELOCATE)}
        />
      ) : null}
      {layout.style === "original" ? (
        <ObsChoice
          label={t("obsConfig.stripe")}
          options={textOptions(t, STRIPES)}
          value={own.stripe}
          onChange={(stripe) => onChange({ stripe }, RELOCATE)}
        />
      ) : null}
      {layout.style === "card" ? null : (
        <AlignPhoto id="alerts" label={t("obsConfig.alignImage")} layout={layout} onChange={onChange} />
      )}
      <ObsChoice
        label={t("obsConfig.alignText")}
        options={textOptions(t, THREE_SIDES)}
        value={wordsAlign("alerts", layout)}
        onChange={(align) => onChange({ align }, RELOCATE)}
      />
      <ObsChoice
        label={t("obsConfig.newest")}
        options={textOptions(t, NEWEST)}
        value={own.newest}
        onChange={(newest) => onChange({ newest }, RELOCATE)}
      />
      <Stepper
        label={t("obsConfig.atOnce")}
        value={own.max}
        onStep={(direction) => onChange({ max: stepValue("max", own.max, direction) }, RELOCATE)}
      />
      <Stepper
        label={t("obsConfig.last")}
        value={t("obsConfig.seconds", { count: own.seconds })}
        onStep={(direction) => onChange({ seconds: stepValue("seconds", own.seconds, direction) })}
      />
      <Switch checked={own.lives} onChange={(lives) => onChange({ lives }, RELOCATE)}>
        {t("obsConfig.livesLeft")}
      </Switch>
      <Switch checked={own.sound} onChange={(sound) => onChange({ sound }, RELOCATE)}>
        {t("obsConfig.sound")}
      </Switch>
      {own.sound ? (
        <button
          type="button"
          className="pickButton"
          aria-haspopup="dialog"
          aria-label={t("obsConfig.chooseSounds")}
          onClick={onOpenSounds}
        >
          <ExpeditionIcon name="sound" />
          <span>{t("obsConfig.chooseSounds")}</span>
          <ExpeditionIcon name="down" />
        </button>
      ) : null}
      <fieldset className="obsKinds">
        <legend>{t("obsConfig.whatAlerts")}</legend>
        {ALERT_KINDS.map((kind) => (
          <Checkbox
            key={kind}
            checked={own.kinds[kind]}
            onChange={(checked) => onChange({ kinds: { ...own.kinds, [kind]: checked } }, RELOCATE)}
          >
            {t(`overlay.kinds.${kind}`)}
          </Checkbox>
        ))}
      </fieldset>
    </>
  );
}
