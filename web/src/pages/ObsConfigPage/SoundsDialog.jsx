import { useEffect, useRef, useState } from "react";
import Dialog from "../../components/Expedition/Dialog.jsx";
import ExpeditionIcon from "../../components/Expedition/ExpeditionIcon.jsx";
import OptionGroup from "../../components/Expedition/OptionGroup.jsx";
import Stepper from "../../components/Expedition/Stepper.jsx";
import { useI18n } from "../../i18n";
import { SOUND_KINDS, stepValue } from "../../utils/overlayLayout.js";
import { OPPOSITE_SOUNDS, OVERLAY_SOUNDS, chooseSound, playOverlaySound } from "../../utils/overlaySounds.js";
import { percent } from "./obsOptions.js";

export default function SoundsDialog({ own, playerName, isConnected, onChange, onTest, onClose }) {
  const { t } = useI18n();
  const [kind, setKind] = useState(SOUND_KINDS[0]);
  const firstKindRef = useRef(null);
  const stopRef = useRef(() => {});
  const soundId = own.sounds[kind];
  const opposite = OPPOSITE_SOUNDS[kind];
  const hasSounds = Object.keys(OVERLAY_SOUNDS).length > 0;
  const sharesPair = soundId !== "none" && own.sounds[opposite] !== "none";
  const canTest = isConnected && Boolean(OVERLAY_SOUNDS[soundId]) && own.kinds[kind] !== false;
  const soundName = (id) => OVERLAY_SOUNDS[id] || t("obsConfig.noSound");

  useEffect(() => {
    firstKindRef.current.focus();
    return () => stopRef.current();
  }, []);

  function play(nextId, volume) {
    stopRef.current();
    stopRef.current = playOverlaySound(kind, nextId, volume);
  }

  function choose(nextId) {
    if (nextId !== soundId) {
      onChange({ sounds: chooseSound(own.sounds, kind, nextId) });
    }
    play(nextId, own.volume);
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
              <small>{own.kinds[id] === false ? t("obsConfig.alertOff") : soundName(own.sounds[id])}</small>
            </>
          ),
        }))}
        value={kind}
        onChange={setKind}
      />
      {hasSounds ? (
        <OptionGroup
          label={t("obsConfig.sound")}
          className="choices"
          options={Object.entries({ ...OVERLAY_SOUNDS, none: t("obsConfig.noSound") }).map(([id, name]) => ({
            id,
            content: (
              <>
                <ExpeditionIcon name={id === "none" ? "mute" : "play"} />
                <span>{name}</span>
              </>
            ),
          }))}
          value={soundId}
          onChange={choose}
        />
      ) : (
        <p className="soundEmpty">{t("obsConfig.noSounds")}</p>
      )}
      {sharesPair ? (
        <p className="hint">{t("obsConfig.soundPair", { name: t(`overlay.kinds.${opposite}`) })}</p>
      ) : null}
      <div className="soundFoot">
        <Stepper label={t("obsConfig.volume")} value={percent(own.volume)} onStep={stepVolume} />
        <button type="button" className="outline" disabled={!canTest} onClick={() => onTest(kind)}>
          <ExpeditionIcon name="obs" />
          {t("obsConfig.testInObs")}
        </button>
      </div>
      {hasSounds && !isConnected ? (
        <p className="hint">{t("obsConfig.notConnected", { name: playerName })}</p>
      ) : null}
    </Dialog>
  );
}
