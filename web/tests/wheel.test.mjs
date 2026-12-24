import assert from "node:assert/strict";
import { test } from "node:test";
import {
  centeredDino, mixHalf, placeWinner, shuffle, visibleTiles, zonePath,
} from "../src/components/Roulette/wheel.js";

const dinos = (count) => Array.from({ length: count }, (_, id) => ({ id }));
const ids = (order) => order.map(({ id }) => id).sort((a, b) => a - b);

test("la ruleta termina siempre en el dino que eligió el servidor", () => {
  for (const count of [1, 2, 5, 12, 13, 40]) {
    for (let winner = 0; winner < count; winner += 1) {
      const target = 24 + winner;
      const order = placeWinner(shuffle(dinos(count)), target, winner);
      assert.equal(centeredDino(order, target).id, winner);
      assert.deepEqual(ids(order), ids(dinos(count)));
    }
  }
});

test("no se ven dinos repetidos a la vez", () => {
  const order = shuffle(dinos(17));
  for (const position of [0, 3.4, 29, 101.8]) {
    const tiles = visibleTiles(order, position, 12);
    assert.equal(new Set(tiles.map(({ dino }) => dino.id)).size, 12);
    assert.equal(tiles.filter(({ lit }) => lit).length, 1);
    assert.equal(tiles.find(({ lit }) => lit).dino, centeredDino(order, position));
  }
});

test("antes de girar se intercambian dinos sin perder ninguno", () => {
  for (const count of [2, 12, 30]) {
    const order = dinos(count);
    const mixed = mixHalf(order, Math.min(12, count), 0);
    assert.deepEqual(ids(mixed), ids(order));
    assert.notDeepEqual(mixed, order);
  }
});

test("la ruleta de zonas salta al azar, no repite seguidas y acaba en la elegida", () => {
  for (const count of [2, 3, 12, 30]) {
    const path = zonePath(count, 1, 20);
    assert.equal(path.length, 20);
    assert.equal(path.at(-1), 1);
    assert.ok(path.every((index, step) => index >= 0 && index < count && index !== path[step - 1]));
  }
  assert.deepEqual(zonePath(1, 0, 1), [0]);
});
