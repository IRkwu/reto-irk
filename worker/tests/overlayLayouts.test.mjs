import assert from "node:assert/strict";
import { test } from "node:test";
import { findRoom } from "../src/sockets.js";
import { createApp, FakeSocket } from "./fakeCloudflare.mjs";

async function createPlayers() {
  const app = createApp();
  await app.open();
  const ids = [];
  for (const name of ["Ana", "Beto"]) {
    ids.push((await app.call("POST", "/players", { name })).body.id);
  }
  const join = (room) => {
    const socket = new FakeSocket();
    app.sockets.join(room, socket);
    return socket;
  };
  return { ...app, ids, join };
}

test("cada jugador guarda su diseño con su revisión", async () => {
  const { call, ids } = await createPlayers();
  const save = (id, layout) => call("PUT", `/overlay-layouts/${id}`, { layout, source: "ventana" });
  assert.deepEqual((await call("GET", `/public/overlay-layouts/${ids[0]}`)).body, {
    player_id: ids[0],
    revision: 0,
    layout: null,
  });
  const saved = await Promise.all([save(ids[0], { style: "tek" }), save(ids[0], { style: "hud" }), save(ids[1], {})]);
  assert.deepEqual(saved.map(({ body }) => body.revision), [1, 2, 1]);
  assert.deepEqual((await call("GET", `/public/overlay-layouts/${ids[0]}`)).body.layout, { style: "hud" });
  assert.equal((await save(ids[0], { x: "x".repeat(17000) })).status, 422);
  assert.equal((await save(99, {})).status, 404);
  assert.equal((await call("PUT", `/overlay-layouts/${ids[0]}`, { layout: {}, source: "" })).status, 422);
  await call("DELETE", `/players/${ids[0]}`);
  assert.equal((await call("GET", "/overlay-layouts")).body.length, 1);
});

test("un cambio llega solo a ese jugador y a las ventanas de edición", async () => {
  const { call, ids, join } = await createPlayers();
  const [overlay, other, editor] = [join(`overlay:${ids[0]}`), join(`overlay:${ids[1]}`), join("editors")];
  await call("PUT", `/overlay-layouts/${ids[0]}`, { layout: { style: "tek" }, source: "ventana" });
  const message = { type: "layout", player_id: ids[0], revision: 1, layout: { style: "tek" } };
  assert.deepEqual(overlay.received, [message]);
  assert.deepEqual(other.received, []);
  assert.deepEqual(editor.received.at(-1), { ...message, source: "ventana" });
});

test("la presencia espera a la última ventana del jugador y la prueba dice si llegó", async () => {
  const { call, ids, join, sockets } = await createPlayers();
  const editor = join("editors");
  const [first, second] = [join(`overlay:${ids[0]}`), join(`overlay:${ids[0]}`)];
  const connected = () => editor.received.at(-1).connected;
  const testAlert = async () =>
    (await call("POST", `/overlay-layouts/${ids[0]}/test`, { kind: "dino_tamed" })).body.delivered;
  assert.deepEqual(connected(), [ids[0]]);
  first.readyState = 3;
  sockets.leave(first);
  assert.deepEqual(connected(), [ids[0]]);
  assert.equal(await testAlert(), true);
  sockets.leave(second);
  second.readyState = 3;
  assert.deepEqual(connected(), []);
  assert.equal(await testAlert(), false);
});

test("solo el canal de edición es privado", () => {
  assert.deepEqual(findRoom("/ws/challenges/7"), { name: "challenge:7", isPrivate: false });
  assert.deepEqual(findRoom("/ws/overlay-layouts/3"), { name: "overlay:3", isPrivate: false });
  assert.deepEqual(findRoom("/ws/overlay-layouts"), { name: "editors", isPrivate: true });
  assert.equal(findRoom("/ws/otro"), null);
});
