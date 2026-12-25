import assert from "node:assert/strict";
import { test } from "node:test";
import { createGame, FakeSocket } from "./fakeCloudflare.mjs";

async function watchGame(options) {
  const game = await createGame(options);
  const socket = new FakeSocket();
  game.sockets.join(`challenge:${game.challenge.id}`, socket);
  socket.received = [];
  const send = (action, body) => game.call("POST", `${game.path}/roulette/${action}`, body);
  return { ...game, socket, send };
}

test("la ruleta de dinos llega igual a quien la abre y a quien mira", async () => {
  const { call, map, participants, socket, send, challenge } = await watchGame();
  for (const name of ["Rex", "Yutyrannus"]) {
    const { body: dino } = await call("POST", "/dinos", { name });
    await call("POST", `/maps/${map.id}/dinos/${dino.id}`);
  }
  const roulette = { id: "ventana-1", kind: "dino", player_id: participants[0].id };
  const opened = await send("open", roulette);
  assert.equal(opened.status, 200);
  assert.deepEqual(opened.body.pool.map(({ name }) => name), ["Rex", "Yutyrannus"]);
  const spun = await send("roll", roulette);
  assert.ok(spun.body.pool.some(({ id }) => id === spun.body.result.id));
  assert.equal((await send("close", { id: roulette.id })).status, 204);
  assert.deepEqual(socket.received, [
    { type: "roulette_opened", challenge_id: challenge.id, roulette: opened.body },
    { type: "roulette_spun", challenge_id: challenge.id, roulette: spun.body },
    { type: "roulette_closed", challenge_id: challenge.id, roulette: { id: roulette.id } },
  ]);
});

test("la ruleta de zona muestra todas las activas y solo sortea las libres", async () => {
  const { call, map, path, participants, send } = await watchGame({ players: 2 });
  const ids = {};
  for (const name of ["Cueva", "Norte", "Sur"]) {
    ids[name] = (await call("POST", `/maps/${map.id}/spawn-zones`, { name })).body.id;
  }
  await call("PATCH", `/maps/${map.id}/spawn-zones/${ids.Cueva}`, { is_active: false });
  await call("PATCH", `${path}/players/${participants[0].id}`, { spawn_zone_id: ids.Norte });
  const names = (zones) => zones.map(({ name }) => name);
  const { body: other } = await send("roll", { id: "b", kind: "zone", player_id: participants[1].id });
  assert.deepEqual([names(other.zones), names(other.pool), other.result.name], [["Norte", "Sur"], ["Sur"], "Sur"]);
  const { body: owner } = await send("open", { id: "a", kind: "zone", player_id: participants[0].id });
  assert.deepEqual(names(owner.pool), ["Norte", "Sur"]);
});

test("una ruleta que no se puede abrir no avisa a nadie", async () => {
  const { call, path, participants, socket, send } = await watchGame();
  const roulette = { id: "a", kind: "dino", player_id: participants[0].id };
  assert.equal((await send("open", roulette)).status, 404);
  assert.equal((await send("open", { ...roulette, kind: "zone" })).status, 404);
  assert.equal((await send("open", { ...roulette, kind: "otra" })).status, 422);
  assert.equal((await send("open", { ...roulette, player_id: 999 })).status, 404);
  assert.deepEqual(socket.received, []);
  await call("POST", `${path}/cancel`);
  assert.equal((await send("roll", roulette)).status, 400);
  assert.ok(socket.received.every(({ type }) => !type.startsWith("roulette_")));
});
