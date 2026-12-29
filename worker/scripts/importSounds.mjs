import { copyFileSync, existsSync, mkdirSync, readdirSync, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { assetFileName, readCatalog } from "./catalogFiles.mjs";
import { ALERT_FOLDERS, FOLDERS, SPARE_ROAR_FILE, sortSounds } from "./soundFiles.mjs";

const WORKER = fileURLToPath(new URL("..", import.meta.url));
const CATALOG = path.join(WORKER, "catalog");
const SOUNDS = path.join(WORKER, "../web/public/assets/sounds");

function listEntries(folder, prefix = "") {
  return readdirSync(path.join(folder, prefix), { withFileTypes: true }).map(
    (entry) => `${prefix}${entry.name}${entry.isDirectory() ? "/" : ""}`
  );
}

function listFiles(folder) {
  return listEntries(folder).flatMap((entry) =>
    FOLDERS.some((name) => entry === `${name}/`) ? listEntries(folder, entry) : [entry]
  );
}

function findSilentDinos(dinos) {
  return dinos
    .map((dino) => dino.dino_name)
    .filter((name) => !existsSync(path.join(SOUNDS, "dinos", assetFileName(name, "mp3"))));
}

function findSilentFolders() {
  return ALERT_FOLDERS.filter((folder) => {
    const location = path.join(SOUNDS, folder);
    return !existsSync(location) || !readdirSync(location).some((name) => name.endsWith(".mp3"));
  });
}

function main(args) {
  const unknown = args.find((arg) => arg.startsWith("--") && arg !== "--check");
  if (unknown) {
    throw new Error(`Opción desconocida: ${unknown}`);
  }
  const [input, ...extra] = args.filter((arg) => arg !== "--check");
  if (!input || extra.length) {
    throw new Error('Indica una sola carpeta, entre comillas si tiene espacios: pnpm import-sounds "<carpeta>"');
  }
  const folder = path.resolve(WORKER, input);
  if (!statSync(folder, { throwIfNoEntry: false })?.isDirectory()) {
    throw new Error(`No existe la carpeta: ${folder}`);
  }

  const { dinos } = readCatalog(CATALOG);
  const { alerts, roars, errors } = sortSounds(listFiles(folder), dinos);
  if (errors.length) {
    throw new Error(
      `La carpeta tiene errores y no se copió nada:\n- ${errors.join("\n- ")}\nCarpetas válidas: ${FOLDERS.join(", ")}`
    );
  }
  if (args.includes("--check")) {
    console.log("La carpeta es válida. No se copió nada.");
    return;
  }

  [...alerts, ...roars].forEach((file) => {
    const target = path.join(SOUNDS, file);
    mkdirSync(path.dirname(target), { recursive: true });
    copyFileSync(path.join(folder, file), target);
  });
  console.log(`Avisos: ${alerts.length}`);
  console.log(`Rugidos: ${roars.length}`);
  const silentFolders = findSilentFolders();
  if (silentFolders.length) {
    console.log(`Aviso: sin ningún sonido en ${silentFolders.join(", ")}`);
  }
  const silent = findSilentDinos(dinos);
  if (silent.length) {
    const fate = existsSync(path.join(SOUNDS, SPARE_ROAR_FILE)) ? "usarán «otros»" : "no sonarán";
    console.log(`Aviso: ${silent.length} dinos siguen sin rugido y ${fate}: ${silent.join(", ")}`);
  }
}

try {
  main(process.argv.slice(2));
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
