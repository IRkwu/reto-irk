import assert from "node:assert/strict";
import { test } from "node:test";
import { isOverlayPath, readablePath } from "../src/utils/paths.js";

test("una dirección se muestra decodificada", () => {
  assert.equal(readablePath("/jugad%C3%B3r"), "/jugadór");
  assert.equal(readablePath("/mapas/isla"), "/mapas/isla");
});

test("una dirección con una secuencia inválida se muestra tal cual", () => {
  assert.equal(readablePath("/%E0%A4%A"), "/%E0%A4%A");
});

test("solo las direcciones de un reto en OBS cargan la parte de OBS", () => {
  for (const path of ["/obs/9", "/obs/9/", "/overlay/9"]) {
    assert.equal(isOverlayPath(path), true, path);
  }
  for (const path of ["/", "/obs", "/obs/config", "/obs/config/", "/login", "/challenges/9", "/obs/9/otra"]) {
    assert.equal(isOverlayPath(path), false, path);
  }
});
