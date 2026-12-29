import assert from "node:assert/strict";
import { test } from "node:test";
import {
  pageOf,
  pendingOf,
  readNewEvents,
  soundFor,
  soundKindOf,
  tamedDinoOf,
  turnAt,
} from "../src/utils/overlayFeed.js";
import { createLayout } from "../src/utils/overlayLayout.js";
import { DINO_ROAR, soundFilesFor } from "../src/utils/overlaySounds.js";

const overlay = {
  players: [
    { id_player: 7, challenge_player_id: 70 },
    { id_player: 8, challenge_player_id: 80 },
  ],
  pending_dinos: [
    [1, 70],
    [2, 70],
    [3, 70],
    [4, 80],
    [5, null],
  ].map(([id, owner]) => ({ assignment_id: id, challenge_player_id: owner })),
};

const idsOf = (dinos) => dinos.map((dino) => dino.assignment_id);

function event(id, type, fields) {
  return { id_event: id, event_type: type, seconds_ago: 1, lives_after: 5, ...fields };
}

test("cada OBS ve sus dinos y con Todos se intercalan", () => {
  assert.deepEqual(idsOf(pendingOf(overlay, { owner: "own" }, 7)), [1, 2, 3]);
  assert.deepEqual(idsOf(pendingOf(overlay, { owner: "all" }, 7)), [1, 4, 5, 2, 3]);
  assert.deepEqual(idsOf(pendingOf(overlay, { owner: "own" }, 99)), [1, 4, 5, 2, 3]);
  assert.deepEqual(pendingOf({ players: [], pending_dinos: [] }, { owner: "all" }, 7), []);
});

test("la rotación pasa por todos y dos OBS van a la par", () => {
  const dinos = Array.from({ length: 10 }, (_, index) => index);
  const seen = new Set(Array.from({ length: 10 }, (_, turn) => pageOf(dinos, 3, turn)).flat());
  assert.equal(seen.size, 10);
  assert.deepEqual(pageOf([1, 2], 3, 5), [1, 2]);
  assert.equal(turnAt(16_000, 8), turnAt(23_999, 8));
  assert.notEqual(turnAt(23_999, 8), turnAt(24_000, 8));
});

test("al abrir no se repite el historial y después solo se avisa lo nuevo", () => {
  const first = readNewEvents([event(9, "dino_tamed"), event(8, "life_decreased")], null);
  assert.deepEqual(first, { lastId: 9, fresh: [] });
  const next = readNewEvents([event(11, "life_increased"), event(10, "dino_tamed"), event(9, "dino_tamed")], 9);
  assert.deepEqual([next.lastId, next.fresh.map((item) => item.id_event)], [11, [10, 11]]);
  assert.deepEqual(readNewEvents([], null), { lastId: 0, fresh: [] });
  assert.equal(readNewEvents([event(1, "dino_tamed")], 0).fresh.length, 1);
});

test("tras un corte largo no se repiten avisos viejos", () => {
  const { lastId, fresh } = readNewEvents(
    [event(12, "dino_tamed", { seconds_ago: 3 }), event(11, "dino_tamed", { seconds_ago: 90 })],
    10
  );
  assert.deepEqual([lastId, fresh.map((item) => item.id_event)], [12, [12]]);
});

test("al terminar suena solo el final", () => {
  assert.equal(soundKindOf([event(1, "dino_tamed"), event(2, "challenge_completed")]), "challenge_completed");
  assert.equal(soundKindOf([event(1, "life_decreased", { lives_after: 0 })]), "challenge_lost");
  assert.equal(soundKindOf([event(1, "dino_untamed", { lives_after: 0 })]), "challenge_lost");
  assert.equal(soundKindOf([event(1, "dino_untamed")]), "dino_untamed");
  assert.equal(soundKindOf([event(1, "life_decreased"), event(2, "dino_tamed")]), "dino_tamed");
  assert.equal(soundKindOf([]), null);
});

test("un aviso oculto, apagado o sin sonido no suena", () => {
  const base = createLayout().blocks.alerts;
  const own = { ...base, sound: true, sounds: { ...base.sounds, dino_tamed: "steel", challenge_lost: "steel" } };
  assert.equal(soundFor("dino_tamed", own), "steel");
  assert.equal(soundFor("challenge_lost", own), "steel");
  assert.equal(soundFor("challenge_started", own), "none");
  assert.equal(soundFor(null, own), "none");
  assert.equal(soundFor("dino_tamed", { ...own, sound: false }), "none");
  assert.equal(soundFor("dino_tamed", { ...own, visible: false }), "none");
  assert.equal(soundFor("dino_tamed", { ...own, kinds: { ...own.kinds, dino_tamed: false } }), "none");
});

test("el rugido usa el dino tameado y si falta la música de tameo", () => {
  assert.deepEqual(soundFilesFor("dino_tamed", DINO_ROAR, "Dire Bear"), ["dinos/dire_bear", "tame_small"]);
  assert.deepEqual(soundFilesFor("dino_tamed", DINO_ROAR, null), ["tame_small"]);
  assert.deepEqual(soundFilesFor("life_increased", "engram"), ["engram"]);
});

test("un sonido que el aviso no ofrece no suena", () => {
  assert.deepEqual(soundFilesFor("dino_untamed", DINO_ROAR, "Rex"), []);
  assert.deepEqual(soundFilesFor("dino_tamed", "none", "Rex"), []);
  assert.deepEqual(soundFilesFor("dino_tamed", "steel", "Rex"), []);
});

test("el rugido es el del último dino tameado", () => {
  const events = [
    event(1, "dino_tamed", { dino_name: "Rex" }),
    event(2, "dino_tamed", { dino_name: "Dodo" }),
    event(3, "life_increased"),
  ];
  assert.equal(tamedDinoOf(events), "Dodo");
  assert.equal(tamedDinoOf([event(1, "life_increased")]), null);
});
