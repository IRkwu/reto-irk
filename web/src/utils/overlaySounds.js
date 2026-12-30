import { normalizeDinoName } from "./dinoIcons.js";

export const DINO_ROAR = "roar";
export const ROAR_FOLDER = "dinos";
export const SPARE_ROAR = `${ROAR_FOLDER}/otros`;
const SAMPLE_DINO = "Rex";
export const SHAPE_BARS = 60;

export const SOUND_FOLDERS = {
  dino_tamed: "dino_tameado",
  dino_untamed: "tameo_deshecho",
  life_increased: "vida_anadida",
  life_decreased: "vida_perdida",
  challenge_completed: "reto_completado",
  challenge_lost: "reto_perdido",
};

function isRoar(file) {
  return file.startsWith(`${ROAR_FOLDER}/`);
}

export function soundsOf(kind, files) {
  const own = files.filter((file) => file.startsWith(`${SOUND_FOLDERS[kind]}/`));
  return kind === "dino_tamed" && files.some(isRoar) ? [DINO_ROAR, ...own] : own;
}

export function soundTitle(soundId) {
  return soundId.slice(soundId.indexOf("/") + 1);
}

export function soundFileFor(soundId, dinoName, files) {
  const candidates =
    soundId === DINO_ROAR ? [`${ROAR_FOLDER}/${normalizeDinoName(dinoName)}`, SPARE_ROAR] : [soundId];
  return candidates.find((file) => files.includes(file)) ?? null;
}

export function sampleFileFor(soundId, files) {
  const file = soundFileFor(soundId, SAMPLE_DINO, files);
  return file ?? (soundId === DINO_ROAR ? (files.find(isRoar) ?? null) : null);
}

const loaded = new Map();
let audio = null;

function load(file) {
  audio ??= new AudioContext();
  if (!loaded.has(file)) {
    const request = fetch(encodeURI(`/assets/sounds/${file}.mp3`).replace(/#/g, "%23"))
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

export function shapeOf(samples, bars) {
  const size = samples.length / bars;
  const peaks = Array.from({ length: bars }, (_, bar) => {
    let peak = 0;
    for (let index = Math.floor(bar * size); index < Math.floor((bar + 1) * size); index += 1) {
      peak = Math.max(peak, Math.abs(samples[index]));
    }
    return peak;
  });
  const highest = Math.max(...peaks) || 1;
  return peaks.map((peak) => peak / highest);
}

export async function loadSoundShape(file) {
  const buffer = await load(file);
  return shapeOf(buffer.getChannelData(0), SHAPE_BARS);
}

export function playOverlaySound(file, volume, { onStart, onEnd } = {}) {
  if (file === null) {
    return () => {};
  }

  let source = null;
  let stopped = false;

  load(file)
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
      source.onended = () => {
        if (!stopped) {
          onEnd?.();
        }
      };
      source.start();
      onStart?.(buffer.duration);
    })
    .catch(() => {});

  return () => {
    stopped = true;
    source?.stop();
  };
}
