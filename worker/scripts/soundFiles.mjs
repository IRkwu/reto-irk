import { ROAR_FOLDER, SOUND_FOLDERS, SPARE_ROAR } from "../../web/src/utils/overlaySounds.js";
import { assetFileName } from "./catalogFiles.mjs";

export const ALERT_FOLDERS = Object.values(SOUND_FOLDERS);
export const FOLDERS = [...ALERT_FOLDERS, ROAR_FOLDER];
export const SPARE_ROAR_FILE = `${SPARE_ROAR}.mp3`;

const SYSTEM_FILES = ["desktop.ini", "thumbs.db", ".ds_store"];

function findError(file, roarFiles) {
  const [folder] = file.split("/");
  if (!FOLDERS.includes(folder) || !file.endsWith(".mp3")) {
    return `«${file}» no es un mp3 dentro de una carpeta de sonidos`;
  }
  return folder === ROAR_FOLDER && !roarFiles.has(file) ? `«${file}» no es el rugido de un dino del catálogo` : null;
}

export function sortSounds(files, dinos) {
  const roarFiles = new Set([
    SPARE_ROAR_FILE,
    ...dinos.map((dino) => `${ROAR_FOLDER}/${assetFileName(dino.dino_name, "mp3")}`),
  ]);
  const found = files.filter((file) => !SYSTEM_FILES.includes(file.split("/").at(-1).toLowerCase()));
  const errors = found.map((file) => findError(file, roarFiles)).filter(Boolean);

  return {
    alerts: found.filter((file) => !file.startsWith(`${ROAR_FOLDER}/`)),
    roars: found.filter((file) => file.startsWith(`${ROAR_FOLDER}/`)),
    errors: found.length ? errors : ["La carpeta no tiene ningún mp3"],
  };
}
