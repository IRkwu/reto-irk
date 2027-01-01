import assert from "node:assert/strict";
import { test } from "node:test";
import { createGame } from "./fakeCloudflare.mjs";

test("el historial trae los retos que empezaron con sus jugadores y dinos", async () => {
  const { call, map, challenge, participants, assignments, path } = await createGame({ players: 2 });
  const post = async (url, body) => (await call("POST", url, body)).body;
  const history = async (query = "") => (await call("GET", `/challenges/history${query}`)).body;
  const addChallenge = (name) => post("/challenges", { name, map_id: map.id, player_count: 1 });

  assert.deepEqual(await history(), []);
  await post(`${path}/start`);
  await post(`${path}/assignments/${assignments[0].id}/tame`, {});
  await addChallenge("Borrador");
  const unplayed = await addChallenge("Cancelado sin empezar");
  await post(`/challenges/${unplayed.id}/cancel`);
  const newer = await addChallenge("Cancelado en partida");
  const newerPath = `/challenges/${newer.id}`;
  const participant = await post(`${newerPath}/players`, {
    player_id: participants[0].player_id,
    position: 1,
  });
  await post(`${newerPath}/assignments`, { player_id: participant.id, dino_id: assignments[0].dino_id });
  await post(`${newerPath}/start`);
  await post(`${newerPath}/cancel`);

  const records = await history();
  assert.deepEqual(records.map((record) => record.challenge.id), [newer.id, challenge.id]);
  const [recent, older] = records;
  assert.deepEqual([recent.players.length, recent.assignments.length], [1, 1]);
  const { body: detail } = await call("GET", path);
  const { id, name, map_id, game, status, current_lives, started_at, completed_at } = detail;
  assert.deepEqual(older.challenge, {
    id, name, map_id, game, status, current_lives, started_at, completed_at,
  });
  assert.deepEqual(
    older.players,
    participants.map(({ id, player_id }) => ({ id, player_id }))
  );
  const { body: current } = await call("GET", `${path}/assignments`);
  assert.deepEqual(
    older.assignments,
    current.map(({ id, player_id, dino_id, is_tamed, tamed_at, dino }) => ({
      id,
      player_id,
      dino_id,
      is_tamed,
      tamed_at,
      dino: { id: dino.id, name: dino.name, image_url: dino.image_url },
    }))
  );
  assert.equal(older.assignments[0].is_tamed, true);
  assert.deepEqual(await history("?limit=1"), [recent]);
  assert.deepEqual(await history("?skip=1&limit=1"), [older]);
  for (const { id: assignmentId } of assignments.slice(1)) {
    await post(`${path}/assignments/${assignmentId}/tame`, {});
  }
  assert.deepEqual(
    (await history()).map((record) => record.challenge.status),
    ["cancelled", "completed"]
  );
});
