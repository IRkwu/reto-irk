import assert from "node:assert/strict";
import test from "node:test";
import { pendingOf } from "../src/utils/overlayFeed.js";
import { sampleOverlay } from "../src/utils/overlaySamples.js";

const PLAYERS = [6, 2, 5, 1, 4, 3].map((id) => ({ id, name: `Jugador ${id}`, icon_url: null }));

function idsFor(players, playerId) {
  return sampleOverlay({ players, playerId, challenge: null, zoneName: "Zona" }).players.map(
    (player) => player.id_player
  );
}

test("la vista previa usa los cuatro primeros jugadores creados y siempre incluye al elegido", () => {
  assert.deepEqual(idsFor(PLAYERS, 2), [1, 2, 3, 4]);
  assert.deepEqual(idsFor(PLAYERS, 6), [1, 2, 3, 6]);
  assert.deepEqual(idsFor([PLAYERS[1]], 2), [2, -2, -3, -4]);
});

test("cada jugador de la vista previa tiene sus propios dinos, menos que los de todos", () => {
  PLAYERS.forEach(({ id }) => {
    const overlay = sampleOverlay({ players: PLAYERS, playerId: id, challenge: null, zoneName: "Zona" });
    assert.equal(pendingOf(overlay, { owner: "own" }, id).length, 3);
    assert.equal(pendingOf(overlay, { owner: "all" }, id).length, 12);
  });
});
