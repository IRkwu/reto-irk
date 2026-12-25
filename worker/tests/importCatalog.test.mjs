import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { cpSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { CURRENT_CATALOG, planCatalog } from "../scripts/catalogChanges.mjs";
import { assetFileName, findErrors, parseCsv, readCatalog } from "../scripts/catalogFiles.mjs";
import { today } from "../src/database.js";
import { createDatabase } from "./fakeCloudflare.mjs";

const EVOLVED = "ark_survival_evolved";
const ASCENDED = "ark_survival_ascended";

function createCatalog() {
  return {
    maps: [{ map_name: "The Island", game: EVOLVED }],
    dinos: [
      { dino_name: "Rex", game: EVOLVED },
      { dino_name: "Dire Bear", game: ASCENDED },
    ],
    mapDinos: [
      { map_name: "The Island", dino_name: "Rex" },
      { map_name: "The Island", dino_name: "Dire Bear" },
    ],
    zones: [{ map_name: "The Island", zone_name: "Carl's Zone", difficulty: "Easy" }],
  };
}

function createImport() {
  const { sqlite } = createDatabase();
  const read = (sql) => sqlite.prepare(sql).all().map((row) => ({ ...row }));
  const run = (catalog) => {
    const { statements, stats } = planCatalog(catalog, CURRENT_CATALOG.map(read));
    sqlite.exec(statements.join("\n"));
    return stats;
  };
  return { sqlite, read, run };
}

const CSV_FILES = {
  "maps.csv": "map_name,game\nThe Island,ark_survival_evolved\n",
  "dinos.csv": "dino_name,game\nRex,ark_survival_evolved\n",
  "map_dinos.csv": "map_name,dino_name\nThe Island,Rex\n",
  "spawn_zones.csv": "map_name,zone_name,difficulty\nThe Island,Beach,Easy\n",
};

function createFolder(t) {
  const folder = mkdtempSync(path.join(tmpdir(), "reto-irk-prueba-"));
  t.after(() => rmSync(folder, { recursive: true }));
  return folder;
}

function writeCsvFiles(folder, files = {}) {
  mkdirSync(folder, { recursive: true });
  for (const [name, content] of Object.entries({ ...CSV_FILES, ...files })) {
    writeFileSync(path.join(folder, name), content);
  }
  return folder;
}

test("importa una vez y repetirlo no cambia nada", () => {
  const { read, run } = createImport();
  assert.deepEqual(run(createCatalog()), {
    "Añadido en mapas": 1,
    "Añadido en dinos": 2,
    "Añadido en dinos por mapa": 2,
    "Añadido en zonas": 1,
  });
  assert.deepEqual(run(createCatalog()), {});
  assert.deepEqual(read("SELECT name, image_url FROM dinos"), [
    { name: "Rex", image_url: "/assets/dinos/rex.webp" },
    { name: "Dire Bear", image_url: "/assets/dinos/dire_bear.webp" },
  ]);
});

test("al actualizar respeta lo puesto a mano y no reactiva ni borra", () => {
  const { sqlite, read, run } = createImport();
  sqlite.exec(`
    INSERT INTO maps (name, image_url) VALUES ('the island', '/propia.png');
    INSERT INTO dinos (name, image_url, is_active, updated_at)
      VALUES ('direbear', ' ', 0, '2000-01-01'), ('Dino propio', NULL, 1, '2000-01-01');
    INSERT INTO dino_maps (map_id, dino_id, is_active) VALUES (1, 1, 0);
    INSERT INTO spawn_zones (map_id, name, difficulty, point_x, point_y) VALUES (1, 'Carls zone', 'Hard', 5, 6);
  `);
  run(createCatalog());
  assert.deepEqual(read("SELECT name, image_url FROM maps"), [{ name: "the island", image_url: "/propia.png" }]);
  assert.deepEqual(read("SELECT name, game, image_url, is_active FROM dinos ORDER BY id"), [
    { name: "Dire Bear", game: ASCENDED, image_url: "/assets/dinos/dire_bear.webp", is_active: 0 },
    { name: "Dino propio", game: EVOLVED, image_url: null, is_active: 1 },
    { name: "Rex", game: EVOLVED, image_url: "/assets/dinos/rex.webp", is_active: 1 },
  ]);
  assert.deepEqual(read("SELECT name, updated_at FROM dinos ORDER BY id"), [
    { name: "Dire Bear", updated_at: today() },
    { name: "Dino propio", updated_at: "2000-01-01" },
    { name: "Rex", updated_at: today() },
  ]);
  assert.deepEqual(read("SELECT dino_id, is_active FROM dino_maps ORDER BY id"), [
    { dino_id: 1, is_active: 0 },
    { dino_id: 3, is_active: 1 },
  ]);
  assert.deepEqual(read("SELECT id, name, difficulty, point_x FROM spawn_zones"), [
    { id: 1, name: "Carl's Zone", difficulty: "Easy", point_x: 5 },
  ]);
  const catalog = createCatalog();
  catalog.zones[0].difficulty = "";
  assert.deepEqual(run(catalog), {});
});

test("los errores de los CSV se nombran y sugieren el correcto", () => {
  const catalog = createCatalog();
  catalog.dinos.push({ dino_name: "rex", game: "otro" });
  catalog.mapDinos.push({ map_name: "The Islnd", dino_name: "Rex" });
  catalog.zones.push({ map_name: "The Island", zone_name: "", difficulty: "Imposible" });
  assert.deepEqual(findErrors(createCatalog()), []);
  assert.deepEqual(findErrors(catalog), [
    "dinos.csv: «rex» está repetido",
    "spawn_zones.csv: hay una fila sin nombre",
    "dinos.csv: juego no válido «otro» en «rex»",
    "spawn_zones.csv: dificultad no válida «Imposible» en «»",
    "map_dinos.csv: «The Islnd» no está en maps.csv; ¿quizás «The Island»?",
  ]);
});

test("lee comillas, comas y saltos de Windows, y forma el nombre de la imagen", () => {
  assert.deepEqual(parseCsv('a,b\r\n"x, y","di ""no"""'), [
    ["a", "b"],
    ["x, y", 'di "no"'],
  ]);
  assert.equal(assetFileName(" Ñandú (X-1) "), "nandu_x_1.webp");
});

test("los nombres con apóstrofo se importan y quedan relacionados", () => {
  const { read, run } = createImport();
  const catalog = createCatalog();
  catalog.maps.push({ map_name: "Bob's Tall Tales", game: ASCENDED });
  catalog.dinos.push({ dino_name: "Bob's Rex", game: ASCENDED });
  catalog.mapDinos.push({ map_name: "Bob's Tall Tales", dino_name: "Bob's Rex" });
  catalog.zones.push({ map_name: "Bob's Tall Tales", zone_name: "Dead Man's Cove", difficulty: "Hard" });
  run(catalog);
  assert.deepEqual(
    read(`
      SELECT m.name AS map, d.name AS dino, z.name AS zone
      FROM maps m
      JOIN dino_maps l ON l.map_id = m.id
      JOIN dinos d ON d.id = l.dino_id
      JOIN spawn_zones z ON z.map_id = m.id
      WHERE d.name = 'Bob''s Rex'
    `),
    [{ map: "Bob's Tall Tales", dino: "Bob's Rex", zone: "Dead Man's Cove" }]
  );
  assert.deepEqual(run(catalog), {});
});

test("una comilla en medio de un campo es un carácter más", () => {
  assert.deepEqual(parseCsv('a,b\nBig "Al" Zone,1\n6" cliff,2\nBeach,3'), [
    ["a", "b"],
    ['Big "Al" Zone', "1"],
    ['6" cliff', "2"],
    ["Beach", "3"],
  ]);
});

test("unas comillas sin cerrar dan un error que nombra el CSV", (t) => {
  const folder = writeCsvFiles(createFolder(t), {
    "spawn_zones.csv": 'map_name,zone_name,difficulty\nThe Island,"Beach,Easy\nThe Island,Cave,Hard\n',
  });
  assert.throws(() => readCatalog(folder), { message: "Al CSV spawn_zones.csv le falta cerrar unas comillas" });
});

test("solo un fallo de decodificación dice que el CSV no está en UTF-8", (t) => {
  const latin1 = writeCsvFiles(createFolder(t), { "maps.csv": Buffer.from("map_name,game\nIsl\xe1,x\n", "latin1") });
  assert.throws(() => readCatalog(latin1), { message: "El CSV maps.csv no está en UTF-8: guárdalo como «CSV UTF-8»" });
  const unreadable = createFolder(t);
  mkdirSync(path.join(unreadable, "maps.csv"));
  assert.throws(() => readCatalog(unreadable), { code: "EISDIR" });
});

test("el comando muestra los avisos antes de abortar por errores", (t) => {
  const root = createFolder(t);
  for (const part of ["scripts", "src", "package.json"]) {
    cpSync(fileURLToPath(new URL(`../${part}`, import.meta.url)), path.join(root, "worker", part), { recursive: true });
  }
  writeCsvFiles(path.join(root, "api/import_data"), {
    "dinos.csv": "dino_name,game\nRex,ark_survival_evolved\nSolo,otro\n",
  });
  const { status, stdout, stderr } = spawnSync(
    process.execPath,
    [path.join(root, "worker/scripts/importCatalog.mjs"), "--check"],
    { encoding: "utf8" }
  );
  assert.equal(status, 1);
  assert.match(stderr, /El catálogo tiene errores y no se importó/);
  assert.match(stdout, /^Aviso: Dinos sin mapa: Solo$/m);
});
