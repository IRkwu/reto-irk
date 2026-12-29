import { useEffect, useRef, useState } from "react";
import Dialog from "../../components/Expedition/Dialog.jsx";
import ExpeditionIcon from "../../components/Expedition/ExpeditionIcon.jsx";
import OptionGroup from "../../components/Expedition/OptionGroup.jsx";
import Stepper from "../../components/Expedition/Stepper.jsx";
import { useI18n } from "../../i18n";
import { soundFor } from "../../utils/overlayFeed.js";
import { SOUND_KINDS, stepValue } from "../../utils/overlayLayout.js";
import { DINO_ROAR, playOverlaySound, sampleFileFor, soundsOf, soundTitle } from "../../utils/overlaySounds.js";
import { SOUND_FILES } from "../../utils/soundFiles.js";
import { percent } from "./obsOptions.js";

export default function SoundsDialog({ own, isConnected, onChange, onTest, onClose }) {
  const { t } = useI18n();
  const [kind, setKind] = useState(SOUND_KINDS[0]);
  const firstKindRef = useRef(null);
  const stopRef = useRef(() => {});
  const soundName = (id) => {
    if (id === "none") {
      return t("obsConfig.noSound");
    }
    return id === DINO_ROAR ? t("obsConfig.roar") : soundTitle(id);
  };
  const soundId = soundFor(kind, own, SOUND_FILES);
  const canTest = isConnected && soundId !== "none";

  useEffect(() => {
    firstKindRef.current.focus();
    return () => stopRef.current();
  }, []);

  function play(nextId, volume) {
    stopRef.current();
    stopRef.current = playOverlaySound(sampleFileFor(nextId, SOUND_FILES), volume);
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
        label={t("obsConfig.soundsTitle")}
        className="soundKinds"
        options={SOUND_KINDS.map((id) => ({
          id,
          ref: id === SOUND_KINDS[0] ? firstKindRef : undefined,
          content: (
            <>
              <b>{t(`overlay.kinds.${id}`)}</b>
              <small>{soundName(soundFor(id, own, SOUND_FILES))}</small>
            </>
          ),
        }))}
        value={kind}
        onChange={selectKind}
      />
      <div className="choices" role="group" aria-label={t("obsConfig.sound")}>
        {soundsOf(kind, SOUND_FILES).map((id) => (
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
