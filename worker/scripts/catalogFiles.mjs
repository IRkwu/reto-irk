import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { DIFFICULTIES, GAMES } from "../src/rules.js";

const FILES = {
  maps: { file: "maps.csv", columns: ["map_name", "game"], key: ["map_name"] },
  dinos: { file: "dinos.csv", columns: ["dino_name", "game"], key: ["dino_name"] },
  mapDinos: { file: "map_dinos.csv", columns: ["map_name", "dino_name"], key: ["map_name", "dino_name"] },
  zones: { file: "spawn_zones.csv", columns: ["map_name", "zone_name", "difficulty"], key: ["map_name", "zone_name"] },
};

export function nameKey(name) {
  return name.toLowerCase().replace(/[^a-z0-9]+/g, "");
}

export function assetFileName(name, extension = "webp") {
  const slug = name
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");
  return `${slug}.${extension}`;
}

export function parseCsv(content, file) {
  const rows = [[""]];
  let isQuoted = false;
  for (let index = 0; index < content.length; index += 1) {
    const char = content[index];
    const row = rows.at(-1);
    if (char === '"' && isQuoted && content[index + 1] === '"') {
      row[row.length - 1] += '"';
      index += 1;
    } else if (char === '"' && (isQuoted || row.at(-1) === "")) {
      isQuoted = !isQuoted;
    } else if (char === "," && !isQuoted) {
      row.push("");
    } else if (char === "\n" && !isQuoted) {
      rows.push([""]);
    } else if (char !== "\r" || isQuoted) {
      row[row.length - 1] += char;
    }
  }
  if (isQuoted) {
    throw new Error(`Al CSV ${file} le falta cerrar unas comillas`);
  }
  return rows;
}

export function readRows(folder, { file, columns }) {
  const location = path.join(folder, file);
  if (!existsSync(location)) {
    throw new Error(`Archivo CSV no encontrado: ${location}`);
  }

  const bytes = readFileSync(location);
  let content;
  try {
    content = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    throw new Error(`El CSV ${file} no está en UTF-8: guárdalo como «CSV UTF-8»`);
  }

  const [header, ...rows] = parseCsv(content, file);
  const missing = columns.filter((column) => !header.includes(column));
  if (missing.length) {
    throw new Error(`Al CSV ${file} le faltan columnas: ${missing.join(", ")}`);
  }
  return rows
    .map((row) => Object.fromEntries(columns.map((column) => [column, (row[header.indexOf(column)] ?? "").trim()])))
    .filter((row) => Object.values(row).some(Boolean));
}

export function readCatalog(folder) {
  return Object.fromEntries(Object.entries(FILES).map(([name, source]) => [name, readRows(folder, source)]));
}

function countEdits(from, to) {
  let previous = Array.from({ length: to.length + 1 }, (_, index) => index);
  for (let row = 1; row <= from.length; row += 1) {
    const current = [row];
    for (let column = 1; column <= to.length; column += 1) {
      const change = previous[column - 1] + (from[row - 1] === to[column - 1] ? 0 : 1);
      current.push(Math.min(change, previous[column] + 1, current[column - 1] + 1));
    }
    previous = current;
  }
  return previous.at(-1);
}

function suggest(name, known) {
  const [closest] = known
    .map((candidate) => ({ candidate, edits: countEdits(nameKey(name), nameKey(candidate)) }))
    .sort((a, b) => a.edits - b.edits);
  return closest && closest.edits <= Math.max(2, name.length / 3) ? `; ¿quizás «${closest.candidate}»?` : "";
}

function findRowErrors(catalog) {
  return Object.entries(FILES).flatMap(([name, { file, key }]) => {
    const seen = new Set();
    return catalog[name].flatMap((row) => {
      const keys = key.map((column) => nameKey(row[column]));
      const id = keys.join("|");
      const isRepeated = seen.has(id);
      seen.add(id);
      if (!keys.every(Boolean)) {
        return [`${file}: hay una fila sin nombre`];
      }
      return isRepeated ? [`${file}: «${key.map((column) => row[column]).join(" / ")}» está repetido`] : [];
    });
  });
}

function findUnknown(catalog, name, column, source) {
  const known = catalog[source].map((row) => row[column]);
  const keys = new Set(known.map(nameKey));
  const unknown = new Set(catalog[name].map((row) => row[column]).filter((value) => value && !keys.has(nameKey(value))));
  return [...unknown].map(
    (value) => `${FILES[name].file}: «${value}» no está en ${FILES[source].file}${suggest(value, known)}`
  );
}

export function findErrors(catalog) {
  return [
    ...findRowErrors(catalog),
    ...["maps", "dinos"].flatMap((name) =>
      catalog[name]
        .filter((row) => !GAMES.includes(row.game))
        .map((row) => `${FILES[name].file}: juego no válido «${row.game}» en «${row[FILES[name].key[0]]}»`)
    ),
    ...catalog.zones
      .filter((row) => row.difficulty && !DIFFICULTIES.includes(row.difficulty))
      .map((row) => `spawn_zones.csv: dificultad no válida «${row.difficulty}» en «${row.zone_name}»`),
    ...findUnknown(catalog, "mapDinos", "map_name", "maps"),
    ...findUnknown(catalog, "mapDinos", "dino_name", "dinos"),
    ...findUnknown(catalog, "zones", "map_name", "maps"),
  ];
}

export function findWarnings(catalog, assetsFolder) {
  const maps = catalog.maps.map((row) => row.map_name);
  const dinos = catalog.dinos.map((row) => row.dino_name);
  const without = (names, rows, column) => {
    const used = new Set(rows.map((row) => nameKey(row[column])));
    return names.filter((name) => !used.has(nameKey(name)));
  };
  const missingImages = (folder, names) =>
    names.map((name) => assetFileName(name)).filter((file) => !existsSync(path.join(assetsFolder, folder, file)));

  const found = {
    "Dinos sin mapa": without(dinos, catalog.mapDinos, "dino_name"),
    "Mapas sin zonas": without(maps, catalog.zones, "map_name"),
  };
  if (existsSync(assetsFolder)) {
    found["Faltan imágenes en maps"] = missingImages("maps", maps);
    found["Faltan imágenes en dinos"] = missingImages("dinos", dinos);
    found["Faltan imágenes en dinos_icons"] = missingImages("dinos_icons", dinos);
  }

  const warnings = Object.entries(found)
    .filter(([, names]) => names.length)
    .map(([title, names]) => `${title}: ${names.join(", ")}`);
  return existsSync(assetsFolder)
    ? warnings
    : [...warnings, `No hay carpeta de imágenes en ${assetsFolder}: no se revisan`];
}
