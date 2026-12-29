import { normalizeDinoName } from "./dinoIcons.js";

export const DINO_ROAR = "roar";
const ROAR_FALLBACK = "tame_small";

export const ALERT_SOUNDS = {
  dino_tamed: [DINO_ROAR, "tame_small", "tame_mid", "tame_large", "mission_collect", "dodoball_max"],
  dino_untamed: ["mission_failing", "mission_warning", "war_drum", "menu_error"],
  life_increased: ["level_up", "attributes", "engram"],
  life_decreased: ["low_health", "muffled_hit", "life_failing", "life_warning"],
  challenge_completed: [
    "objective_completed",
    "crate_win",
    "vein_win",
    "dragon_defeated",
    "genesis2_completed",
    "genesis_victory",
  ],
  challenge_lost: ["crate_lost", "vein_lost", "genesis2_failed", "genesis_defeat", "dodorex"],
};

export function soundFilesFor(kind, soundId, dinoName) {
  if (!ALERT_SOUNDS[kind]?.includes(soundId)) {
    return [];
  }
  if (soundId !== DINO_ROAR) {
    return [soundId];
  }
  const slug = normalizeDinoName(dinoName);
  return slug ? [`dinos/${slug}`, ROAR_FALLBACK] : [ROAR_FALLBACK];
}

const loaded = new Map();
let audio = null;

function load(file) {
  audio ??= new AudioContext();
  if (!loaded.has(file)) {
    const request = fetch(`/assets/sounds/${file}.mp3`)
      .then((response) => {
        if (!response.ok) {
          throw new Error(`HTTP ${response.status}`);
        }
        return response.arrayBuffer();
      })
      .then((data) => audio.decodeAudioData(data));
    request.catch(() => loaded.delete(file));
    loaded.set(file, request);
  }
  return loaded.get(file);
}

function loadFirst([file, ...rest]) {
  return rest.length ? load(file).catch(() => loadFirst(rest)) : load(file);
}

export function playOverlaySound(kind, soundId, volume, dinoName) {
  const files = soundFilesFor(kind, soundId, dinoName);
  if (!files.length) {
    return () => {};
  }

  let source = null;
  let stopped = false;

  loadFirst(files)
    .then((buffer) => {
      if (stopped) {
        return;
      }
      audio.resume();
      const output = audio.createGain();
      output.gain.value = volume ** 2;
      source = audio.createBufferSource();
      source.buffer = buffer;
      source.connect(output).connect(audio.destination);
      source.start();
    })
    .catch(() => {});

  return () => {
    stopped = true;
    source?.stop();
  };
}
