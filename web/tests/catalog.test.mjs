import assert from "node:assert/strict";
import { test } from "node:test";
import {
  listAll, loadMissing, mapWithLimit, matchesText, newestFirst,
} from "../src/utils/listing.js";
import { freeZones, hasZoneNamed, joinZone, ownersOf, splitZone } from "../src/utils/zones.js";

test("listAll recorre todas las páginas", async () => {
  const source = Array.from({ length: 5 }, (_, id) => ({ id }));
  const queries = [];
  const items = await listAll(
    async (query) => {
      queries.push(query);
      return source.slice(query.skip, query.skip + query.limit);
    },
    { id_map: 3 },
    2
  );
  assert.deepEqual(items, source);
  assert.deepEqual(queries.map(({ skip }) => skip), [0, 2, 4]);
  assert.ok(queries.every(({ id_map }) => id_map === 3));
});

test("mapWithLimit conserva el orden y respeta el máximo simultáneo", async () => {
  let running = 0;
  let highest = 0;
  const results = await mapWithLimit([3, 1, 2, 4], 2, async (value) => {
    running += 1;
    highest = Math.max(highest, running);
    await new Promise((resolve) => setTimeout(resolve, value));
    running -= 1;
    return value * 10;
  });
  assert.deepEqual(results, [30, 10, 20, 40]);
  assert.equal(highest, 2);
});

test("al reintentar solo se vuelve a pedir lo que falló", async () => {
  const items = [{ id: 1 }, { id: 2 }, { id: 3 }];
  const loaded = new Map();
  let failing = [2];
  let requested = [];
  const load = async ({ id }) => {
    requested.push(id);
    if (failing.includes(id)) throw new Error(`falló ${id}`);
    return id * 10;
  };

  await assert.rejects(loadMissing(items, 2, loaded, load), /falló 2/);
  assert.deepEqual(requested, [1, 2, 3]);

  failing = [];
  requested = [];
  assert.deepEqual(await loadMissing(items, 2, loaded, load), [10, 20, 30]);
  assert.deepEqual(requested, [2]);
});

test("los retos van del más nuevo al más antiguo aunque compartan fecha", () => {
  const challenges = [2, 10, 1].map((id) => ({ id, created_at: "2026-12-20" }));
  assert.deepEqual(newestFirst(challenges).map(({ id }) => id), [10, 2, 1]);
  assert.deepEqual(challenges.map(({ id }) => id), [2, 10, 1]);
});

test("la búsqueda ignora tildes, espacios y mayúsculas", () => {
  assert.ok(matchesText("Cañón del Río", "canon del"));
  assert.ok(matchesText("Thorny Dragon", "thornyd"));
  assert.ok(!matchesText("Rex", "raptor"));
});

test("la dificultad se separa y se vuelve a unir sin perder el nombre", () => {
  assert.deepEqual(splitZone("South Zone 1 (Very Hard)"), { name: "South Zone 1", level: "Very Hard" });
  assert.deepEqual(splitZone("Cueva (norte)"), { name: "Cueva (norte)", level: "" });
  assert.deepEqual(splitZone("East Zone 1"), { name: "East Zone 1", level: "" });
  assert.equal(joinZone("East Zone 1", "Easy"), "East Zone 1 (Easy)");
  assert.equal(joinZone("East Zone 1", ""), "East Zone 1");
});

test("no admite dos zonas con el mismo nombre aunque cambie la dificultad", () => {
  const zones = [{ id: 1, name: "Costa Sur (Easy)" }, { id: 2, name: "Norte" }];
  assert.ok(hasZoneNamed(zones, "costa sur"));
  assert.ok(!hasZoneNamed(zones, "costa sur", 1));
});

test("las zonas libres incluyen la del propio jugador", () => {
  const zones = [{ id: 1 }, { id: 2 }, { id: 3 }];
  const participants = [{ id: 10, spawn_zone_id: 1 }, { id: 11, spawn_zone_id: 2 }, { id: 12, spawn_zone_id: null }];
  assert.deepEqual(freeZones(zones, participants).map(({ id }) => id), [3]);
  assert.deepEqual(freeZones(zones, participants, 10).map(({ id }) => id), [1, 3]);
});

test("ownersOf reúne quién ocupa cada zona, sin contar al propio jugador", () => {
  const participants = [
    { id: 10, spawn_zone_id: 1, player: { name: "Ana" } },
    { id: 11, spawn_zone_id: 2, player: { name: "Leo" } },
    { id: 12, spawn_zone_id: null, player: { name: "Mei" } },
  ];
  assert.deepEqual([...ownersOf(participants, 10)], [[2, { name: "Leo" }]]);
});
