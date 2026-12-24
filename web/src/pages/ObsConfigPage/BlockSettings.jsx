import ExpeditionIcon from "../../components/Expedition/ExpeditionIcon.jsx";
import Stepper from "../../components/Expedition/Stepper.jsx";
import { useI18n } from "../../i18n";
import { stepValue } from "../../utils/overlayLayout.js";
import AlertSettings from "./AlertSettings.jsx";
import BlockOwnSettings from "./BlockOwnSettings.jsx";
import { percent } from "./obsOptions.js";

export default function BlockSettings({
  id,
  layout,
  overlay,
  playerId,
  playerName,
  onChange,
  onOpenSounds,
  onHide,
  onClose,
}) {
  const { t } = useI18n();
  const own = layout.blocks[id];
  const hasNoPlate = layout.style === "original" && ["lives", "tames"].includes(id);

  function step(field, direction, options) {
    onChange({ [field]: stepValue(field, own[field], direction) }, options);
  }

  return (
    <>
      <div className="obsFloatHead">
        <b>{t(`obsConfig.blocks.${id}`)}</b>
        <button type="button" className="obsHide" onClick={onHide}>
          <ExpeditionIcon name="eyeOff" size={16} />
          {t("obsConfig.hide")}
        </button>
        <button type="button" className="stepButton" aria-label={t("obsConfig.closeSettings")} onClick={onClose}>
          <ExpeditionIcon name="close" size={16} />
        </button>
      </div>
      {id === "alerts" ? (
        <AlertSettings layout={layout} onChange={onChange} onOpenSounds={onOpenSounds} />
      ) : (
        <BlockOwnSettings
          id={id}
          layout={layout}
          overlay={overlay}
          playerId={playerId}
          playerName={playerName}
          onChange={onChange}
        />
      )}
      <div className="obsCommon">
        <Stepper
          label={t("obsConfig.size")}
          value={percent(own.size)}
          onStep={(direction) => step("size", direction, { relocate: true })}
        />
        {hasNoPlate ? null : (
          <Stepper
            label={t("obsConfig.background")}
            value={own.background ? percent(own.background) : t("obsConfig.none")}
            onStep={(direction) => step("background", direction)}
          />
        )}
        <Stepper
          label={t("obsConfig.opacity")}
          value={percent(own.opacity)}
          onStep={(direction) => step("opacity", direction)}
        />
      </div>
    </>
  );
}
