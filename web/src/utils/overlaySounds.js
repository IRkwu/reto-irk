export const OVERLAY_SOUNDS = {};

export const OPPOSITE_SOUNDS = {
  dino_tamed: "dino_untamed",
  dino_untamed: "dino_tamed",
  life_increased: "life_decreased",
  life_decreased: "life_increased",
  challenge_completed: "challenge_lost",
  challenge_lost: "challenge_completed",
};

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

export function playOverlaySound(kind, soundId, volume) {
  if (!OVERLAY_SOUNDS[soundId]) {
    return () => {};
  }

  let source = null;
  let stopped = false;

  load(`${soundId}-${kind}`)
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

export function chooseSound(sounds, kind, soundId) {
  const opposite = OPPOSITE_SOUNDS[kind];
  const followsPair = soundId !== "none" && sounds[opposite] !== "none";
  return { ...sounds, [kind]: soundId, ...(followsPair ? { [opposite]: soundId } : null) };
}
