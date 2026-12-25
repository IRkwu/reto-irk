import assert from "node:assert/strict";
import test from "node:test";
import { buildOverlayPath, pickObsPlayer } from "../src/utils/obsLink.js";

const players = [{ id: 1 }, { id: 2 }, { id: 3 }];

test("el enlace lleva el reto, el jugador y el idioma", () => {
  assert.equal(buildOverlayPath({ challengeId: 7, playerId: 2, language: "es" }), "/obs/7?player=2&lang=es");
  assert.equal(
    buildOverlayPath({ challengeId: 7, playerId: 2, language: "en", isPreview: true }),
    "/obs/7?player=2&lang=en&preview=1"
  );
});

test("desde un reto se abre un jugador que participa", () => {
  const participantIds = [2, 3];
  assert.equal(pickObsPlayer({ players, participantIds, storedId: 3, mustParticipate: true }), 3);
  assert.equal(pickObsPlayer({ players, participantIds, storedId: 1, mustParticipate: true }), 2);
});

test("sin reto elegido se recuerda el último jugador", () => {
  assert.equal(pickObsPlayer({ players, participantIds: [2], storedId: 1, mustParticipate: false }), 1);
  assert.equal(pickObsPlayer({ players, participantIds: [2], storedId: 9, mustParticipate: false }), 2);
  assert.equal(pickObsPlayer({ players, participantIds: [], storedId: null, mustParticipate: true }), 1);
  assert.equal(pickObsPlayer({ players: [], participantIds: [], storedId: 1, mustParticipate: false }), null);
});
