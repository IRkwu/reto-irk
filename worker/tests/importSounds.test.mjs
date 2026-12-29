import assert from "node:assert/strict";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { SOUND_KINDS } from "../../web/src/utils/overlayLayout.js";
import { ALERT_SOUNDS, DINO_ROAR } from "../../web/src/utils/overlaySounds.js";
import { readCatalog } from "../scripts/catalogFiles.mjs";
import { extractAudio, findSilentDinos, findSoundErrors, isOwnAudio, readSounds } from "../scripts/soundFiles.mjs";

const CATALOG = fileURLToPath(new URL("../catalog", import.meta.url));
const DINOS = [{ dino_name: "Rex" }, { dino_name: "Dire Bear" }, { dino_name: "Dodo" }];

function createOggPage(serial, data) {
  const header = Buffer.alloc(27);
  header.write("OggS", 0, "latin1");
  header.writeUInt32LE(serial, 14);
  header[26] = 1;
  return Buffer.concat([header, Buffer.from([data.length]), Buffer.from(data)]);
}

function createOpusAsset(frames) {
  const header = Buffer.alloc(17);
  header.write("UE4OPUS", 0, "latin1");
  header.writeUInt16LE(48000, 8);
  header.writeUInt32LE(5760, 10);
  header[14] = 2;
  header.writeUInt16LE(frames.length, 15);
  const packets = frames.flatMap((frame) => {
    const size = Buffer.alloc(2);
    size.writeUInt16LE(frame.length);
    return [size, frame];
  });
  return Buffer.concat([Buffer.from("cabecera del asset"), header, ...packets, Buffer.from("final del asset")]);
}

function readPages(audio) {
  const pages = [];
  let start = 0;
  while (start < audio.length) {
    const segments = [...audio.subarray(start + 27, start + 27 + audio[start + 26])];
    const body = start + 27 + segments.length;
    const end = body + segments.reduce((total, size) => total + size, 0);
    pages.push({
      capture: audio.toString("latin1", start, start + 4),
      granule: audio.readBigInt64LE(start + 6),
      data: audio.subarray(body, end),
    });
    start = end;
  }
  return pages;
}

function createSounds() {
  return {
    dinoSounds: [
      { dino_name: "Rex", sound: "Sound/rex" },
      { dino_name: "Dire Bear", sound: "" },
    ],
    alertSounds: [{ sound_id: "tame_small", kind: "dino_tamed", sound: "Sound/tame" }],
  };
}

test("de un asset Vorbis saca solo las páginas de su primer audio", () => {
  const first = createOggPage(7, "uno");
  const second = createOggPage(7, "dos");
  const asset = Buffer.concat([Buffer.from("basura"), first, second, createOggPage(8, "otro")]);
  assert.deepEqual(extractAudio(asset), Buffer.concat([first, second]));
});

test("de un asset Opus arma un Ogg con sus cuadros intactos", () => {
  const frames = [Buffer.from("cuadro corto"), Buffer.alloc(300, 5)];
  const pages = readPages(extractAudio(createOpusAsset(frames)));
  assert.deepEqual(
    pages.map((page) => page.capture),
    ["OggS", "OggS", "OggS", "OggS"]
  );
  assert.equal(pages[0].data.toString("latin1", 0, 8), "OpusHead");
  assert.equal(pages[0].data[9], 2);
  assert.equal(pages[0].data.readUInt32LE(12), 48000);
  assert.deepEqual(
    pages.slice(2).map((page) => page.data),
    frames
  );
  assert.equal(pages.at(-1).granule, 5760n);
});

test("un asset sin audio no devuelve nada", () => {
  assert.equal(extractAudio(Buffer.from("sin sonido")), null);
});

test("los errores de las listas de sonidos se nombran", () => {
  assert.deepEqual(findSoundErrors(createSounds(), DINOS, SOUND_KINDS), []);
  const { dinoSounds, alertSounds } = createSounds();
  dinoSounds.push({ dino_name: "rex", sound: "Sound/rex" }, { dino_name: "Rexx", sound: "Sound/rex" });
  alertSounds.push(
    { sound_id: "tame_small", kind: "dino_tamed", sound: "Sound/tame" },
    { sound_id: "Nivel Nuevo", kind: "life_increased", sound: "Sound/level" },
    { sound_id: "empty_sound", kind: "life_increased", sound: "" },
    { sound_id: "victory", kind: "otro", sound: "Sound/victory" }
  );
  assert.deepEqual(findSoundErrors({ dinoSounds, alertSounds }, DINOS, SOUND_KINDS), [
    "dino_sounds.csv: «rex» está repetido",
    "dino_sounds.csv: «Rexx» no está en dinos.csv",
    "alert_sounds.csv: «tame_small» está repetido",
    "alert_sounds.csv: la fila «Nivel Nuevo» está incompleta o su nombre no es válido",
    "alert_sounds.csv: la fila «empty_sound» está incompleta o su nombre no es válido",
    "alert_sounds.csv: aviso no válido «otro» en «victory»",
  ]);
});

test("distingue un audio propio de una ruta del juego", () => {
  assert.equal(isOwnAudio("malwyn.MP3"), true);
  assert.equal(isOwnAudio("PrimalEarth/Dinos/Carno/Sounds/s_carno_startled"), false);
});

test("los dinos sin fila o con la fila vacía quedan sin rugido", () => {
  assert.deepEqual(findSilentDinos(createSounds(), DINOS), ["Dire Bear", "Dodo"]);
});

test("las listas reales no tienen errores", () => {
  const { dinos } = readCatalog(CATALOG);
  assert.deepEqual(findSoundErrors(readSounds(CATALOG), dinos, SOUND_KINDS), []);
});

test("la web ofrece en cada aviso los sonidos de la lista, en su orden", () => {
  const { alertSounds } = readSounds(CATALOG);
  const listed = SOUND_KINDS.map((kind) => [
    kind,
    alertSounds.filter((row) => row.kind === kind).map((row) => row.sound_id),
  ]);
  const offered = Object.entries(ALERT_SOUNDS).map(([kind, ids]) => [kind, ids.filter((id) => id !== DINO_ROAR)]);
  assert.deepEqual(Object.fromEntries(offered), Object.fromEntries(listed));
});
