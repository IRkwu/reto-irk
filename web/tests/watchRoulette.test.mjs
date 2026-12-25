import assert from "node:assert/strict";
import { test } from "node:test";
import { refreshOrder } from "../src/components/Roulette/wheel.js";
import {
  createRouletteId, isOwnRoulette, NOT_WATCHING, watchRoulette,
} from "../src/components/Roulette/watchRoulette.js";

const pool = [{ id: 1 }, { id: 2 }];
const opened = (id, isBusy = false) => ({ type: "roulette_opened", roulette: { id, pool }, isBusy });
const spun = (id, isBusy = false) => ({ type: "roulette_spun", roulette: { id, pool, result: pool[1] }, isBusy });
const closed = (id) => ({ type: "roulette_closed", roulette: { id } });
const watch = (...actions) => actions.reduce(watchRoulette, NOT_WATCHING);

test("quien mira ve abrir, girar, volver a girar y cerrar", () => {
  assert.equal(watch(opened("a")).shown.spin, null);
  assert.deepEqual(watch(opened("a"), spun("a")).shown.spin, { item: pool[1], pool, again: false });
  assert.equal(watch(opened("a"), spun("a"), spun("a")).shown.spin.again, true);
  assert.equal(watch(opened("a"), spun("a"), closed("a")).shown, null);
});

test("no interrumpe otra ventana y quien llega tarde la ve en el siguiente giro", () => {
  assert.equal(watch(opened("a", true), spun("a", true)).shown, null);
  assert.equal(watch(opened("a", true), spun("a")).shown.id, "a");
});

test("la que se cierra a mano no vuelve a abrirse, pero la siguiente sí", () => {
  const dismissed = [opened("a"), { type: "dismissed" }, spun("a")];
  assert.equal(watch(...dismissed).shown, null);
  assert.equal(watch(...dismissed, opened("b")).shown.id, "b");
});

test("las cerradas a mano no vuelven aunque haya otra en medio o se reconecte", () => {
  const dismissed = [opened("a"), { type: "dismissed" }, opened("b"), { type: "dismissed" }];
  assert.equal(watch(...dismissed, spun("a")).shown, null);
  assert.equal(watch(...dismissed, spun("b")).shown, null);
  assert.equal(watch(...dismissed, { type: "reconnected" }, spun("a")).shown, null);
});

test("un giro que llega después del cierre no abre la ruleta", () => {
  assert.equal(watch(opened("a"), closed("a"), spun("a")).shown, null);
  assert.equal(watch(opened("a", true), closed("a"), spun("a")).shown, null);
  assert.equal(watch(opened("a"), opened("b"), closed("a"), spun("a")).shown.id, "b");
});

test("un cierre atrasado no cierra la ruleta siguiente y reconectar limpia la actual", () => {
  assert.equal(watch(opened("a"), opened("b"), closed("a")).shown.id, "b");
  assert.equal(watch(opened("a"), { type: "reconnected" }).shown, null);
});

test("cada ventana reconoce sus propias ruletas", () => {
  const [first, second] = [createRouletteId(), createRouletteId()];
  assert.notEqual(first, second);
  assert.ok(isOwnRoulette(first) && isOwnRoulette(second));
  assert.equal(isOwnRoulette("otra-ventana-1"), false);
});

test("si la lista cambia, la ruleta quita los que faltan y añade los nuevos", () => {
  const order = [{ id: 3 }, { id: 1 }, { id: 2 }];
  const next = [{ id: 1 }, { id: 2 }, { id: 4 }];
  assert.deepEqual(refreshOrder(order, next).map(({ id }) => id), [1, 2, 4]);
  assert.deepEqual(refreshOrder(order, order), order);
});
