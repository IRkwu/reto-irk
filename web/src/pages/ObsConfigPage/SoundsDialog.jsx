import { useEffect, useRef, useState } from "react";
import Dialog from "../../components/Expedition/Dialog.jsx";
import ExpeditionIcon from "../../components/Expedition/ExpeditionIcon.jsx";
import OptionGroup from "../../components/Expedition/OptionGroup.jsx";
import Stepper from "../../components/Expedition/Stepper.jsx";
import { useI18n } from "../../i18n";
import { SOUND_KINDS, stepValue } from "../../utils/overlayLayout.js";
import { ALERT_SOUNDS, playOverlaySound } from "../../utils/overlaySounds.js";
import { percent } from "./obsOptions.js";

const SAMPLE_DINO = "Rex";

export default function SoundsDialog({ own, isConnected, onChange, onTest, onClose }) {
  const { t } = useI18n();
  const [kind, setKind] = useState(SOUND_KINDS[0]);
  const firstKindRef = useRef(null);
  const stopRef = useRef(() => {});
  const soundOf = (alertKind) =>
    ALERT_SOUNDS[alertKind].includes(own.sounds[alertKind]) ? own.sounds[alertKind] : "none";
  const soundName = (id) => (id === "none" ? t("obsConfig.noSound") : t(`obsConfig.sounds.${id}`));
  const soundId = soundOf(kind);
  const canTest = isConnected && soundId !== "none" && own.kinds[kind] !== false;

  useEffect(() => {
    firstKindRef.current.focus();
    return () => stopRef.current();
  }, []);

  function play(nextId, volume) {
    stopRef.current();
    stopRef.current = playOverlaySound(kind, nextId, volume, SAMPLE_DINO);
  }

  function selectKind(nextKind) {
    stopRef.current();
    setKind(nextKind);
  }

  function toggle(id) {
    onChange({ sounds: { ...own.sounds, [kind]: id === soundId ? "none" : id } });
  }

  function stepVolume(direction) {
    const volume = stepValue("volume", own.volume, direction);
    onChange({ volume });
    play(soundId, volume);
  }

  return (
    <Dialog open bare dismissible title={t("obsConfig.soundsTitle")} className="chooser soundMenu" onClose={onClose}>
      <div className="pickerHead">
        <h2>{t("obsConfig.soundsTitle")}</h2>
        <span />
        <button type="button" className="square" aria-label={t("common.close")} onClick={onClose}>
          <ExpeditionIcon name="close" />
        </button>
      </div>
      <OptionGroup
        label={t("obsConfig.blocks.alerts")}
        className="soundKinds"
        options={SOUND_KINDS.map((id) => ({
          id,
          ref: id === SOUND_KINDS[0] ? firstKindRef : undefined,
          content: (
            <>
              <b>{t(`overlay.kinds.${id}`)}</b>
              <small>{own.kinds[id] === false ? t("obsConfig.alertOff") : soundName(soundOf(id))}</small>
            </>
          ),
        }))}
        value={kind}
        onChange={selectKind}
      />
      <div className="choices" role="group" aria-label={t("obsConfig.sound")}>
        {ALERT_SOUNDS[kind].map((id) => (
          <div key={id} className="soundChoice">
            <button
              type="button"
              className="soundPlay"
              aria-label={t("obsConfig.playSound", { name: soundName(id) })}
              onClick={() => play(id, own.volume)}
            >
              <ExpeditionIcon name="play" />
            </button>
            <button type="button" aria-pressed={id === soundId} onClick={() => toggle(id)}>
              {soundName(id)}
            </button>
          </div>
        ))}
      </div>
      <div className="soundFoot">
        <Stepper label={t("obsConfig.volume")} value={percent(own.volume)} onStep={stepVolume} />
        <button type="button" className="outline" disabled={!canTest} onClick={() => onTest(kind)}>
          <ExpeditionIcon name="obs" />
          {t("obsConfig.testInObs")}
        </button>
      </div>
    </Dialog>
  );
}
