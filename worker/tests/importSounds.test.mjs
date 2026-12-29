import assert from "node:assert/strict";
import { test } from "node:test";
import { sortSounds } from "../scripts/soundFiles.mjs";

const DINOS = [{ dino_name: "Rex" }, { dino_name: "Dire Bear" }];

function sort(files) {
  return sortSounds(files, DINOS);
}

function misplaced(file) {
  return `«${file}» no es un mp3 dentro de una carpeta de sonidos`;
}

function unknownRoar(file) {
  return `«${file}» no es el rugido de un dino del catálogo`;
}

test("separa los rugidos de los avisos", () => {
  const files = ["dino_tameado/Fanfarria.mp3", "reto_completado/Victoria épica.mp3", "dinos/dire_bear.mp3"];
  assert.deepEqual(sort(files), {
    alerts: ["dino_tameado/Fanfarria.mp3", "reto_completado/Victoria épica.mp3"],
    roars: ["dinos/dire_bear.mp3"],
    errors: [],
  });
});

test("un dino del catálogo y el rugido de reserva valen", () => {
  assert.deepEqual(sort(["dinos/rex.mp3", "dinos/otros.mp3"]).errors, []);
});

test("un dino que no está en el catálogo se nombra", () => {
  assert.deepEqual(sort(["dinos/rexx.mp3"]).errors, [unknownRoar("dinos/rexx.mp3")]);
});

test("lo que está mal puesto se nombra", () => {
  const files = ["golpe.mp3", "otra/", "vida_perdida/viejos/", "vida_perdida/algo.mp3/", "vida_perdida/golpe.wav", "dinos/rex.ogg"];
  assert.deepEqual(sort(files).errors, files.map(misplaced));
});

test("los archivos del sistema se ignoran", () => {
  const system = ["desktop.ini", "Thumbs.db", ".DS_Store", "dinos/desktop.ini", "vida_perdida/Thumbs.db"];
  assert.deepEqual(sort([...system, "vida_perdida/Golpe.mp3"]), {
    alerts: ["vida_perdida/Golpe.mp3"],
    roars: [],
    errors: [],
  });
});

test("una carpeta sin mp3 es un error", () => {
  const empty = ["La carpeta no tiene ningún mp3"];
  assert.deepEqual(sort([]).errors, empty);
  assert.deepEqual(sort(["desktop.ini"]).errors, empty);
});
