import assert from "node:assert/strict";
import { test } from "node:test";
import { createApp, createGame } from "./fakeCloudflare.mjs";

test("los nombres no se repiten y los datos no válidos se rechazan", async () => {
  const { call, open } = createApp();
  await open();
  const { body: rex } = await call("POST", "/dinos", { name: "Rex" });
  assert.equal(rex.is_active, true);
  assert.equal((await call("POST", "/dinos", { name: " rex " })).status, 409);
  await call("POST", "/dinos", { name: "Águila" });
  assert.equal((await call("POST", "/dinos", { name: " águila " })).status, 409);
  assert.equal((await call("POST", "/maps", { name: "Mapa", game: "otro" })).status, 422);
  assert.equal((await call("PATCH", `/dinos/${rex.id}`, { name: null })).status, 422);
  assert.equal((await call("GET", "/dinos?limit=500")).status, 422);
});

test("las búsquedas por nombre son parciales, sin distinguir mayúsculas y sin límite de largo", async () => {
  const { call, map } = await createGame();
  await call("POST", `/maps/${map.id}/spawn-zones`, { name: "Zona norte" });
  const searches = [
    ["/dinos?search=", "INO 1-", ["Dino 1-1", "Dino 1-2"]],
    ["/dinos?name=", "INO 1-2", ["Dino 1-2"]],
    [`/maps/${map.id}/spawn-zones?search=`, "NORTE", ["Zona norte"]],
    ["/players?name=", "UGADOR", ["Jugador 1"]],
  ];
  for (const [path, part, expected] of searches) {
    const found = await call("GET", `${path}${encodeURIComponent(part)}`);
    assert.deepEqual(found.body.map(({ name }) => name), expected, path);
    const long = await call("GET", `${path}${"x".repeat(60)}`);
    assert.deepEqual([long.status, long.body], [200, []], path);
  }
});

test("un dino quitado del mapa queda desactivado y puede volver", async () => {
  const { call, map, participants, path } = await createGame();
  const { body: dino } = await call("POST", "/dinos", { name: "Yutyrannus" });
  const roulette = { id: "prueba", kind: "dino", player_id: participants[0].id };
  const openRoulette = () => call("POST", `${path}/roulette/open`, roulette);
  const link = `/maps/${map.id}/dinos/${dino.id}`;
  await call("POST", link);
  assert.deepEqual((await openRoulette()).body.pool.map(({ name }) => name), ["Yutyrannus"]);
  assert.equal((await call("DELETE", link)).status, 204);
  assert.equal((await call("DELETE", link)).status, 404);
  assert.equal((await openRoulette()).status, 404);
  await call("POST", link);
  assert.equal((await call("POST", `${path}/roulette/roll`, roulette)).body.result.name, "Yutyrannus");
});

test("los mapas traen sus zonas y dinos contados solo si se piden", async () => {
  const { call, open } = createApp();
  await open();
  const { body: map } = await call("POST", "/maps", { name: "Fjordur" });
  await call("POST", "/maps", { name: "Vacío" });
  const { body: zone } = await call("POST", `/maps/${map.id}/spawn-zones`, { name: "Norte" });
  await call("POST", `/maps/${map.id}/spawn-zones`, { name: "Sur" });
  await call("PATCH", `/maps/${map.id}/spawn-zones/${zone.id}`, { is_active: false });
  for (const fields of [{ name: "Rex" }, { name: "Dodo" }, { name: "Gigante", game: "ark_survival_ascended" }]) {
    const { body: dino } = await call("POST", "/dinos", fields);
    await call("POST", `/maps/${map.id}/dinos/${dino.id}`);
    if (fields.name === "Dodo") {
      await call("DELETE", `/maps/${map.id}/dinos/${dino.id}`);
    }
  }
  const { body: counted } = await call("GET", "/maps?with_counts=true");
  assert.deepEqual(
    counted.map((item) => [item.name, item.zone_count, item.dino_count, item.evolved_dino_count]),
    [["Fjordur", 1, 2, 1], ["Vacío", 0, 0, 0]]
  );
  const { body: plain } = await call("GET", "/maps");
  assert.equal("zone_count" in plain[0], false);
});

test("no se borra lo que usa un reto", async () => {
  const { call, map, participants, assignments, path } = await createGame();
  const { body: zone } = await call("POST", `/maps/${map.id}/spawn-zones`, { name: "Zona" });
  await call("PATCH", `${path}/players/${participants[0].id}`, { spawn_zone_id: zone.id });
  assert.equal((await call("DELETE", `/maps/${map.id}`)).status, 409);
  assert.equal((await call("DELETE", `/dinos/${assignments[0].dino_id}`)).status, 409);
  assert.equal((await call("DELETE", `/maps/${map.id}/spawn-zones/${zone.id}`)).status, 409);
  assert.equal((await call("DELETE", `/players/${participants[0].player_id}`)).status, 400);
});

test("el punto de una zona lleva dos coordenadas dentro del mapa y se puede quitar", async () => {
  const { call, map } = await createGame();
  const zones = `/maps/${map.id}/spawn-zones`;
  for (const point of [{ point_x: 5 }, { point_x: 5, point_y: null }, { point_x: 5, point_y: 101 }]) {
    assert.equal((await call("POST", zones, { name: "Zona", ...point })).status, 422);
  }
  const { body: zone } = await call("POST", zones, { name: "Zona", difficulty: "Easy", point_x: 10.5, point_y: 0 });
  assert.deepEqual([zone.point_x, zone.point_y, zone.difficulty], [10.5, 0, "Easy"]);
  const { body: cleared } = await call("PATCH", `${zones}/${zone.id}`, { point_x: null, point_y: null });
  assert.deepEqual([cleared.point_x, cleared.point_y, cleared.difficulty], [null, null, "Easy"]);
});

test("el fondo del jugador se guarda, se conserva y se quita", async () => {
  const { call, open } = createApp();
  await open();
  const { body: dino } = await call("POST", "/dinos", { name: "Rex" });
  const { body: player } = await call("POST", "/players", { name: "Ana", banner: { tone: "abyss", dino_id: dino.id } });
  assert.equal(player.banner.dino.name, "Rex");
  const change = async (fields) => (await call("PATCH", `/players/${player.id}`, fields)).body.banner;
  assert.equal((await change({ name: "Ana B" })).tone, "abyss");
  await call("DELETE", `/dinos/${dino.id}`);
  assert.deepEqual(await change({}), { tone: "abyss", dino: null });
  assert.equal(await change({ banner: null }), null);
  assert.equal((await call("POST", "/players", { name: "Beto", banner: { tone: "rosa" } })).status, 422);
});
