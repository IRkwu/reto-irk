import Checkbox from "../../components/Expedition/Checkbox.jsx";
import Stepper from "../../components/Expedition/Stepper.jsx";
import Switch from "../../components/Expedition/Switch.jsx";
import { useI18n } from "../../i18n";
import { ALERT_KINDS, ALIGNS, alignOf, stepValue } from "../../utils/overlayLayout.js";
import ObsChoice from "./ObsChoice.jsx";
import { RELOCATE, alignOptions, textOptions } from "./obsOptions.js";

const ANIMATIONS = { slide: "slide", grow: "grow", flip: "flip", fade: "fade" };
const ENTRIES = { left: "left", right: "right", top: "top", bottom: "bottom" };
const NEWEST = { first: "first", last: "lastPlace" };

export default function AlertSettings({ layout, onChange }) {
  const { t } = useI18n();
  const own = layout.blocks.alerts;

  return (
    <>
      <div className="obsFields">
        <div className="obsColumn">
          <ObsChoice
            label={t("obsConfig.alignment")}
            options={alignOptions(t, ALIGNS)}
            value={alignOf("alerts", layout)}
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
          <Switch checked={own.lives} onChange={(lives) => onChange({ lives }, RELOCATE)}>
            {t("obsConfig.livesLeft")}
          </Switch>
        </div>
        <div className="obsColumn">
          <ObsChoice
            label={t("obsConfig.animation")}
            options={textOptions(t, ANIMATIONS)}
            value={own.animation}
            onChange={(animation) => onChange({ animation }, RELOCATE)}
          />
          <ObsChoice
            label={t("obsConfig.enterFrom")}
            options={textOptions(t, ENTRIES)}
            value={own.enterFrom}
            isIdle={own.animation !== "slide"}
            onChange={(enterFrom) => onChange({ enterFrom }, RELOCATE)}
          />
          <Stepper
            label={t("obsConfig.last")}
            value={t("obsConfig.seconds", { count: own.seconds })}
            onStep={(direction) => onChange({ seconds: stepValue("seconds", own.seconds, direction) })}
          />
        </div>
      </div>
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
