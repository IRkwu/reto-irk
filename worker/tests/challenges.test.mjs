import assert from "node:assert/strict";
import { test } from "node:test";
import { createGame, FakeSocket } from "./fakeCloudflare.mjs";

async function startGame(options) {
  const game = await createGame(options);
  const started = await game.call("POST", `${game.path}/start`);
  assert.equal(started.status, 200);
  const tame = (assignment) => game.call("POST", `${game.path}/assignments/${assignment.id}/tame`, {});
  return { ...game, tame };
}

test("un reto se completa solo al tamear el último dino", async () => {
  const { call, path, assignments, tame } = await startGame({ players: 2 });
  for (const assignment of assignments) {
    assert.equal((await call("GET", path)).body.status, "active");
    assert.equal((await tame(assignment)).body.is_tamed, true);
  }
  const { body: ended } = await call("GET", path);
  assert.deepEqual([ended.status, ended.current_lives, ended.completed_dinos_count], ["completed", 8, 4]);
  assert.ok(ended.completed_at);
  assert.equal((await call("POST", `${path}/cancel`)).status, 400);
  const { body: events } = await call("GET", `${path}/events`);
  assert.deepEqual(events.slice(0, 2).map(({ event_type: type }) => type), ["challenge_completed", "dino_tamed"]);
});

test("un reto se pierde solo al llegar a cero vidas", async () => {
  const { call, path } = await startGame();
  await call("POST", `${path}/lives/decrease`, {});
  const { body: lost } = await call("POST", `${path}/lives/decrease`, {});
  assert.deepEqual([lost.status, lost.current_lives], ["cancelled", 0]);
  const { body: events } = await call("GET", `${path}/events`);
  assert.deepEqual(
    events.slice(0, 2).map(({ event_type: type, lives_after: lives }) => [type, lives]),
    [["challenge_cancelled", 0], ["life_decreased", 0]]
  );
  assert.equal((await call("POST", `${path}/lives/increase`, {})).status, 400);
});

test("reabrir deshace el último tameo o la última vida perdida", async (t) => {
  t.mock.timers.enable({ apis: ["Date"], now: Date.now() });
  const { call, path, assignments, tame } = await startGame();
  const types = async () => (await call("GET", `${path}/events`)).body.map(({ event_type: type }) => type);
  const [lowerId, higherId] = assignments;
  assert.ok(lowerId.id < higherId.id);
  await tame(higherId);
  t.mock.timers.tick(1000);
  await tame(lowerId);
  const { body: reopened } = await call("POST", `${path}/reopen`);
  assert.deepEqual(
    [reopened.status, reopened.completed_at, reopened.current_lives, reopened.completed_dinos_count],
    ["active", null, 3, 1]
  );
  const { body: current } = await call("GET", `${path}/assignments`);
  const pending = current.filter(({ is_tamed: isTamed }) => !isTamed);
  assert.deepEqual(pending.map(({ id }) => id), [lowerId.id]);
  assert.deepEqual(await types(), ["dino_tamed", "challenge_started"]);
  for (let index = 0; index < 3; index += 1) {
    await call("POST", `${path}/lives/decrease`, {});
  }
  const { body: again } = await call("POST", `${path}/reopen`);
  assert.deepEqual([again.status, again.current_lives], ["active", 1]);
  assert.deepEqual((await types()).slice(0, 2), ["life_decreased", "life_decreased"]);
});

test("reabrir un reto perdido al desmarcar un dino lo deja tameado como estaba", async () => {
  const { call, path, assignments, tame } = await startGame();
  const readDino = async () =>
    (await call("GET", `${path}/assignments`)).body.find(({ id }) => id === assignments[0].id);
  await tame(assignments[0]);
  const before = await readDino();
  await call("POST", `${path}/lives/decrease`, {});
  await call("POST", `${path}/lives/decrease`, {});
  await call("POST", `${path}/assignments/${assignments[0].id}/untame`);
  assert.equal((await call("GET", path)).body.status, "cancelled");
  assert.equal((await call("POST", `${path}/reopen`)).body.current_lives, 1);
  const after = await readDino();
  assert.deepEqual([after.is_tamed, after.tamed_by_player_id], [true, before.tamed_by_player_id]);
  assert.ok(after.tamed_at);
});

test("solo se reabre un reto terminado que llegó a empezar", async () => {
  const draft = await createGame();
  assert.equal((await draft.call("POST", `${draft.path}/reopen`)).status, 400);
  await draft.call("POST", `${draft.path}/cancel`);
  assert.equal((await draft.call("POST", `${draft.path}/reopen`)).status, 400);
  const { call, path } = await startGame();
  await call("POST", `${path}/cancel`, { reason: "Nos fuimos" });
  const { body } = await call("POST", `${path}/reopen`);
  assert.deepEqual([body.status, body.current_lives], ["active", 2]);
  assert.equal((await call("POST", `${path}/reopen`)).status, 200);
});

test("para empezar hacen falta los jugadores, sus perfiles activos y dinos del mapa", async () => {
  const { call, map, path, participants, assignments } = await createGame({ players: 2 });
  const start = async () => (await call("POST", `${path}/start`)).status;
  const profile = `/players/${participants[0].player_id}`;
  await call("PATCH", `${profile}/deactivate`);
  assert.equal(await start(), 400);
  await call("PATCH", `${profile}/activate`);
  await call("DELETE", `/maps/${map.id}/dinos/${assignments[0].dino_id}`);
  assert.equal(await start(), 400);
  await call("POST", `/maps/${map.id}/dinos/${assignments[0].dino_id}`);
  assert.equal(await start(), 200);
});

test("dos clics a la vez no cuentan doble ni se pisan", async () => {
  const { call, path, assignments, tame } = await startGame();
  const tames = await Promise.all([tame(assignments[0]), tame(assignments[0])]);
  assert.deepEqual(tames.map(({ status }) => status), [200, 400]);
  await Promise.all([1, 2, 3].map(() => call("POST", `${path}/lives/decrease`, {})));
  assert.equal((await call("GET", path)).body.current_lives, 0);
  assert.equal((await call("POST", `${path}/lives/decrease`, {})).status, 400);
});

test("un cambio que falla a la mitad no deja nada guardado ni avisa", async () => {
  const { call, env, sockets, path, assignments, tame } = await startGame();
  const socket = new FakeSocket();
  sockets.join(path.replace("/challenges/", "challenge:"), socket);
  env.DB.sqlite.exec("CREATE TRIGGER fallo BEFORE INSERT ON challenge_events BEGIN SELECT RAISE(ABORT, 'fallo'); END");
  const silenced = console.error;
  console.error = () => {};
  assert.equal((await tame(assignments[0])).status, 500);
  console.error = silenced;
  const { body } = await call("GET", path);
  assert.deepEqual([body.current_lives, body.completed_dinos_count, socket.received.length], [2, 0, 1]);
});

test("en un reto activo siempre queda un pendiente al quitar dinos", async () => {
  const { call, path, assignments, tame } = await startGame();
  await tame(assignments[0]);
  assert.equal((await call("DELETE", `${path}/assignments/${assignments[1].id}`)).status, 409);
});

test("no acepta campos protegidos y guarda el motivo al cancelar", async () => {
  const { call, path, participants, assignments } = await startGame();
  assert.equal((await call("PATCH", path, { status: "completed" })).status, 422);
  const [{ player_id, dino_id }] = assignments;
  assert.equal(
    (await call("POST", `${path}/assignments`, { player_id, dino_id, is_tamed: true })).status,
    422
  );
  assert.equal((await call("PATCH", `${path}/players/${participants[0].id}`, { position: 2 })).status, 400);
  assert.equal((await call("POST", `${path}/cancel`, { reason: "x".repeat(121) })).status, 422);
  assert.equal((await call("POST", `${path}/cancel`, { reason: "  Nos fuimos " })).body.status, "cancelled");
  assert.equal((await call("GET", `${path}/events`)).body[0].message, "Nos fuimos");
});

test("cambiar el nombre avisa a las demás pantallas solo si se guardó algo", async () => {
  const { call, sockets, challenge, path } = await startGame();
  const socket = new FakeSocket();
  sockets.join(`challenge:${challenge.id}`, socket);
  socket.received = [];
  assert.equal((await call("PATCH", path, {})).status, 200);
  assert.equal((await call("PATCH", path, { player_count: 2 })).status, 400);
  assert.deepEqual(socket.received, []);
  assert.equal((await call("PATCH", path, { name: "Otro nombre" })).body.name, "Otro nombre");
  assert.deepEqual(socket.received, [{ type: "challenge_updated", challenge_id: challenge.id }]);
});

test("quitar un dino o el reto borra lo suyo", async () => {
  const { call, env, path, assignments } = await createGame({ players: 2 });
  assert.equal((await call("DELETE", `${path}/assignments/${assignments[0].id}`)).status, 204);
  const { body } = await call("GET", path);
  assert.deepEqual([body.total_dinos_count, body.current_lives], [3, 3]);
  assert.equal((await call("DELETE", path)).status, 204);
  const count = (table) => env.DB.sqlite.prepare(`SELECT COUNT(*) AS total FROM ${table}`).get().total;
  assert.deepEqual([count("challenge_players"), count("challenge_dino_assignments"), count("players")], [0, 0, 2]);
});

test("el overlay cuenta por jugador y olvida un tameo deshecho", async () => {
  const { call, path, assignments, tame } = await startGame({ players: 2 });
  const read = async () => (await call("GET", `/public${path}/overlay`)).body;
  await tame(assignments[0]);
  await tame(assignments[2]);
  const before = await read();
  assert.deepEqual(before.players.map(({ tamed_count: total }) => total), [1, 1]);
  assert.deepEqual([before.initial_lives, before.current_lives, before.pending_dinos.length], [4, 6, 2]);
  assert.equal(before.last_tamed_dino.id_dino, assignments[2].dino_id);
  await call("POST", `${path}/assignments/${assignments[2].id}/untame`);
  const after = await read();
  assert.equal(after.last_tamed_dino.id_dino, assignments[0].dino_id);
  assert.equal(after.recent_events[0].event_type, "dino_untamed");
  assert.ok(after.recent_events[0].seconds_ago < 5);
});

test("el overlay lleva la zona de inicio de cada jugador", async () => {
  const { call, path, map, participants } = await createGame({ players: 2 });
  const { body: zone } = await call("POST", `/maps/${map.id}/spawn-zones`, { name: "Zona norte" });
  await call("PATCH", `${path}/players/${participants[0].id}`, { spawn_zone_id: zone.id });
  const { body: overlay } = await call("GET", `/public${path}/overlay`);
  assert.deepEqual(
    overlay.players.map((player) => player.spawn_zone),
    [{ id_spawn_zone: zone.id, name: "Zona norte" }, null]
  );
});

test("la lista de retos trae el último dino tameado de cada uno", async (t) => {
  t.mock.timers.enable({ apis: ["Date"], now: Date.now() });
  const { call, map, path, assignments, tame } = await startGame({ players: 2 });
  await call("POST", "/challenges", { name: "Sin empezar", map_id: map.id, player_count: 1 });
  const lastDinos = async () =>
    (await call("GET", "/challenges")).body.map(({ last_tamed_dino: dino }) => dino);
  const summaryOf = ({ dino: { id, name, image_url: imageUrl } }) => ({ id, name, image_url: imageUrl });
  const [lowestId, middleId, highestTamedId] = assignments;

  assert.deepEqual(await lastDinos(), [null, null]);
  await tame(lowestId);
  t.mock.timers.tick(1000);
  await tame(highestTamedId);
  t.mock.timers.tick(1000);
  await tame(middleId);
  assert.deepEqual(await lastDinos(), [null, summaryOf(middleId)]);
  await call("POST", `${path}/assignments/${middleId.id}/untame`);
  assert.deepEqual(await lastDinos(), [null, summaryOf(highestTamedId)]);
});
