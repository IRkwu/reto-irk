import { useEffect, useRef, useState } from "react";
import Dialog from "../../components/Expedition/Dialog.jsx";
import ExpeditionIcon from "../../components/Expedition/ExpeditionIcon.jsx";
import IconButton from "../../components/Expedition/IconButton.jsx";
import OptionGroup from "../../components/Expedition/OptionGroup.jsx";
import Stepper from "../../components/Expedition/Stepper.jsx";
import { useI18n } from "../../i18n";
import { soundFor } from "../../utils/overlayFeed.js";
import { SOUND_KINDS, stepValue } from "../../utils/overlayLayout.js";
import {
  DINO_ROAR,
  loadSoundShape,
  playOverlaySound,
  sampleFileFor,
  soundsOf,
  soundTitle,
} from "../../utils/overlaySounds.js";
import { SOUND_FILES } from "../../utils/soundFiles.js";
import { percent, sliderOf } from "./obsOptions.js";
import SoundWave from "./SoundWave.jsx";

const NO_SOUND = "none";
const KIND_ICONS = {
  dino_tamed: "dinos",
  dino_untamed: "reset",
  life_increased: "lifeUp",
  life_decreased: "lifeDown",
  challenge_completed: "challenges",
  challenge_lost: "flag",
};

function useSoundShapes(kind) {
  const [shapes, setShapes] = useState({});

  useEffect(() => {
    let isCurrent = true;
    for (const id of soundsOf(kind, SOUND_FILES)) {
      loadSoundShape(sampleFileFor(id, SOUND_FILES))
        .then((shape) => {
          if (isCurrent) {
            setShapes((current) => ({ ...current, [id]: shape }));
          }
        })
        .catch(() => {});
    }
    return () => {
      isCurrent = false;
    };
  }, [kind]);

  return shapes;
}

export default function SoundsDialog({ own, onChange, onClose }) {
  const { t } = useI18n();
  const [kind, setKind] = useState(SOUND_KINDS[0]);
  const [playing, setPlaying] = useState(null);
  const firstKindRef = useRef(null);
  const stopRef = useRef(() => {});
  const playCountRef = useRef(0);
  const shapes = useSoundShapes(kind);
  const soundId = soundFor(kind, own, SOUND_FILES);
  const kindName = t(`overlay.kinds.${kind}`);

  useEffect(() => {
    firstKindRef.current.focus();
    return () => stopRef.current();
  }, []);

  function soundName(id) {
    if (id === NO_SOUND) {
      return t("obsConfig.noSound");
    }
    return id === DINO_ROAR ? t("obsConfig.roar") : soundTitle(id);
  }

  function stop() {
    stopRef.current();
    setPlaying(null);
  }

  function play(id, volume) {
    stop();
    playCountRef.current += 1;
    const turn = playCountRef.current;
    stopRef.current = playOverlaySound(sampleFileFor(id, SOUND_FILES), volume, {
      onStart: (seconds) => setPlaying({ turn, seconds }),
      onEnd: () => setPlaying(null),
    });
  }

  function selectKind(nextKind) {
    stop();
    setKind(nextKind);
  }

  function choose(id) {
    if (id !== soundId) {
      onChange({ sounds: { ...own.sounds, [kind]: id } });
    }
    play(id, own.volume);
  }

  function stepVolume(direction) {
    const volume = stepValue("volume", own.volume, direction);
    onChange({ volume });
    play(soundId, volume);
  }

  return (
    <Dialog open bare dismissible title={t("obsConfig.soundsTitle")} className="chooser soundMenu" onClose={onClose}>
      <div className="soundHead">
        <h2>{t("obsConfig.soundsTitle")}</h2>
        <Stepper
          label={t("obsConfig.volume")}
          value={percent(own.volume)}
          onStep={stepVolume}
          slider={{ ...sliderOf(own, "volume", onChange), onRelease: () => play(soundId, own.volume) }}
        />
        <IconButton icon="close" label={t("common.close")} onClick={onClose} />
      </div>
      <OptionGroup
        label={t("obsConfig.soundsTitle")}
        className="soundKinds"
        options={SOUND_KINDS.map((id) => ({
          id,
          ref: id === SOUND_KINDS[0] ? firstKindRef : undefined,
          title: t(`overlay.kinds.${id}`),
          "aria-label": t(`overlay.kinds.${id}`),
          content: (
            <>
              <ExpeditionIcon name={KIND_ICONS[id]} size={20} />
              <span>{t(`overlay.short.${id}`)}</span>
            </>
          ),
        }))}
        value={kind}
        onChange={selectKind}
      />
      <div className="soundStage">
        <button
          type="button"
          className="soundAgain"
          disabled={soundId === NO_SOUND}
          aria-label={t("obsConfig.replaySound", { name: soundName(soundId) })}
          onClick={() => play(soundId, own.volume)}
        >
          <ExpeditionIcon name="replay" size={24} />
        </button>
        <p>
          <strong>{soundName(soundId)}</strong>
          <small>{kindName}</small>
        </p>
        <div className={playing ? "soundTrack isPlaying" : "soundTrack"}>
          <SoundWave shape={shapes[soundId]} />
          {playing ? (
            <SoundWave
              key={playing.turn}
              className="soundPlayed"
              shape={shapes[soundId]}
              style={{ animationDuration: `${playing.seconds}s` }}
            />
          ) : null}
        </div>
      </div>
      <div key={kind} className="soundCards" role="group" aria-label={kindName}>
        {soundsOf(kind, SOUND_FILES).map((id) => (
          <button key={id} type="button" aria-pressed={id === soundId} onClick={() => choose(id)}>
            {soundName(id)}
            <SoundWave shape={shapes[id]} />
          </button>
        ))}
      </div>
      <button
        type="button"
        className="soundNone"
        aria-pressed={soundId === NO_SOUND}
        onClick={() => choose(NO_SOUND)}
      >
        {soundName(NO_SOUND)}
      </button>
    </Dialog>
  );
}
