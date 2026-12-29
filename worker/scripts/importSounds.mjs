import { spawn } from "node:child_process";
import { existsSync, mkdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { SOUND_KINDS } from "../../web/src/utils/overlayLayout.js";
import { assetFileName, nameKey, readCatalog } from "./catalogFiles.mjs";
import { extractAudio, findSilentDinos, findSoundErrors, isOwnAudio, readSounds } from "./soundFiles.mjs";

const WORKER = fileURLToPath(new URL("..", import.meta.url));
const CATALOG = path.join(WORKER, "catalog");
const OWN_SOUNDS = path.join(CATALOG, "sounds");
const SOUNDS = path.join(WORKER, "../web/public/assets/sounds");
const STEAM_LIBRARIES = "C:/Program Files (x86)/Steam/steamapps/libraryfolders.vdf";
const ARK_IN_LIBRARY = "steamapps/common/ARK";
const ARK_CONTENT = "ShooterGame/Content";
const ROAR_CUT = { max: 3.5, fade: 0.5 };
const CHALLENGE_CUT = { max: 10, fade: 1.5 };
const ALERT_CUT = { max: 4, fade: 0.5 };
const TARGET_VOLUME = -18;
const MAX_GAIN = 24;
const PARALLEL_JOBS = 6;

function findSteamContent() {
  if (!existsSync(STEAM_LIBRARIES)) {
    return undefined;
  }
  return [...readFileSync(STEAM_LIBRARIES, "utf8").matchAll(/"path"\s+"([^"]*)"/g)]
    .map(([, library]) => path.join(library.replaceAll("\\\\", "\\"), ARK_IN_LIBRARY, ARK_CONTENT))
    .find((content) => existsSync(content));
}

function findContent(folder) {
  const content = folder ? path.join(folder, ARK_CONTENT) : findSteamContent();
  if (!content || !existsSync(content)) {
    throw new Error(
      'No encontré ARK: Survival Evolved. Indica su carpeta: pnpm import-sounds "D:\\SteamLibrary\\steamapps\\common\\ARK"'
    );
  }
  return content;
}

function planJobs(dinos, { dinoSounds, alertSounds }, content) {
  const locate = (sound) =>
    isOwnAudio(sound) ? path.join(OWN_SOUNDS, sound) : path.join(content, `${sound}.uasset`);
  const createJob = (sound, target, cut) => ({ sound, source: locate(sound), target: path.join(SOUNDS, target), cut });
  const roarByDino = new Map(dinoSounds.map((row) => [nameKey(row.dino_name), row.sound]));

  return {
    roars: dinos
      .map(({ dino_name }) => ({ dino_name, sound: roarByDino.get(nameKey(dino_name)) }))
      .filter(({ sound }) => sound)
      .map(({ dino_name, sound }) => createJob(sound, path.join("dinos", assetFileName(dino_name, "mp3")), ROAR_CUT)),
    alerts: alertSounds.map(({ sound_id, kind, sound }) =>
      createJob(sound, `${sound_id}.mp3`, kind.startsWith("challenge_") ? CHALLENGE_CUT : ALERT_CUT)
    ),
  };
}

function runFfmpeg(sound, input, args) {
  return new Promise((resolve, reject) => {
    const ffmpeg = spawn("ffmpeg", ["-hide_banner", "-y", "-i", "pipe:0", ...args], {
      stdio: ["pipe", "ignore", "pipe"],
    });
    let log = "";
    ffmpeg.stderr.on("data", (data) => (log += data));
    ffmpeg.stdin.on("error", () => {});
    ffmpeg.on("error", (error) =>
      reject(error.code === "ENOENT" ? new Error("No encontré ffmpeg en el PATH.") : error)
    );
    ffmpeg.on("close", (code) =>
      code === 0 ? resolve(log) : reject(new Error(`No se pudo convertir «${sound}».\n${log.slice(-400)}`))
    );
    ffmpeg.stdin.end(input);
  });
}

async function convert({ sound, source, target, cut: { max, fade } }) {
  const file = readFileSync(source);
  const input = isOwnAudio(sound) ? file : extractAudio(file);
  if (!input) {
    throw new Error(`No encontré audio en «${sound}».`);
  }

  const trim = `silenceremove=start_periods=1:start_threshold=-50dB,atrim=end=${max},afade=t=out:st=${max - fade}:d=${fade}`;
  const log = await runFfmpeg(sound, input, ["-af", `${trim},volumedetect`, "-f", "null", "-"]);
  const mean = Number(log.match(/mean_volume: (\S+) dB/)?.[1]);
  if (!Number.isFinite(mean)) {
    throw new Error(`«${sound}» está en silencio.`);
  }
  const gain = Math.min(MAX_GAIN, TARGET_VOLUME - mean);
  await runFfmpeg(sound, input, [
    "-af",
    `${trim},volume=${gain.toFixed(1)}dB,alimiter=limit=0.89:level=disabled`,
    "-ac",
    "1",
    "-ar",
    "44100",
    "-b:a",
    "96k",
    target,
  ]);
}

async function convertAll(jobs) {
  const pending = [...jobs];
  await Promise.all(
    Array.from({ length: PARALLEL_JOBS }, async () => {
      while (pending.length) {
        try {
          await convert(pending.shift());
        } catch (error) {
          pending.length = 0;
          throw error;
        }
      }
    })
  );
}

async function main(args) {
  const unknown = args.find((arg) => arg.startsWith("--") && arg !== "--check");
  if (unknown) {
    throw new Error(`Opción desconocida: ${unknown}`);
  }
  const [folder, ...extra] = args.filter((arg) => arg !== "--check");
  if (extra.length) {
    throw new Error("Indica una sola carpeta de ARK, entre comillas si tiene espacios.");
  }

  const { dinos } = readCatalog(CATALOG);
  const sounds = readSounds(CATALOG);
  const errors = findSoundErrors(sounds, dinos, SOUND_KINDS);
  if (errors.length) {
    throw new Error(`Las listas de sonidos tienen errores y no se importaron:\n- ${errors.join("\n- ")}`);
  }
  const silent = findSilentDinos(sounds, dinos);
  if (silent.length) {
    console.log(`Aviso: ${silent.length} dinos no tienen rugido y usarán la música de tameo: ${silent.join(", ")}`);
  }

  const { roars, alerts } = planJobs(dinos, sounds, findContent(folder));
  const jobs = [...roars, ...alerts];
  const missing = [...new Set(jobs.map((job) => job.source).filter((source) => !existsSync(source)))];
  if (missing.length) {
    throw new Error(`Faltan archivos de sonido:\n- ${missing.join("\n- ")}`);
  }
  if (args.includes("--check")) {
    console.log("Las listas de sonidos son válidas. No se creó ningún audio.");
    return;
  }

  mkdirSync(path.join(SOUNDS, "dinos"), { recursive: true });
  await convertAll(jobs);
  console.log(`Rugidos: ${roars.length}`);
  console.log(`Avisos: ${alerts.length}`);
}

try {
  await main(process.argv.slice(2));
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
