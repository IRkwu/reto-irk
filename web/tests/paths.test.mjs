import assert from "node:assert/strict";
import { test } from "node:test";
import { readablePath } from "../src/utils/paths.js";

test("una dirección se muestra decodificada", () => {
  assert.equal(readablePath("/jugad%C3%B3r"), "/jugadór");
  assert.equal(readablePath("/mapas/isla"), "/mapas/isla");
});

test("una dirección con una secuencia inválida se muestra tal cual", () => {
  assert.equal(readablePath("/%E0%A4%A"), "/%E0%A4%A");
});
