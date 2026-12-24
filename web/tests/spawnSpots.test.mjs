import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { SPAWN_SPOTS } from "../src/data/spawnSpots.js";
import { normalizeText } from "../src/utils/listing.js";
import {
  buildSpots, coordinateGroups, gpsAt, groupByLevel, labelSide, nearestSpot, ownPointOf,
  pointToSave, stockSpotOf, zoomTransform,
} from "../src/utils/spawnSpots.js";

const EVOLVED = "ark_survival_evolved";
const ASCENDED = "ark_survival_ascended";
const island = { name: "The Island", game: EVOLVED, image_url: "/assets/maps/the_island.webp" };
const custom = { name: "Isla custom", game: EVOLVED, image_url: "https://example.test/isla.png" };
const south = { id: 1, name: "South Zone 1", difficulty: "Easy", point_x: null, point_y: null };

function catalogZones() {
  const file = new URL("../../api/import_data/spawn_zones.csv", import.meta.url);
  const rows = readFileSync(file, "utf8").replace(/^\uFEFF/, "").trim().split(/\r?\n/).slice(1);
  return rows.map((row) => {
    const [map, zone] = row.split(",");
    return { map, zone };
  });
}

test("cada zona del catálogo tiene su punto dentro del mapa y no sobra ninguno", () => {
  const zones = catalogZones();
  const keys = zones.map(
    ({ map, zone }) => `${normalizeText(map)}.${normalizeText(zone)}`
  );
  const stored = Object.entries(SPAWN_SPOTS).flatMap(([map, spots]) =>
    Object.keys(spots).map((zone) => `${map}.${zone}`)
  );
  assert.equal(new Set(keys).size, 188);
  assert.deepEqual(keys.sort(), stored.sort());

  for (const spots of Object.values(SPAWN_SPOTS)) {
    for (const { at, cloud, gps } of Object.values(spots)) {
      assert.ok([at, ...cloud].flat().every((value) => value >= 0 && value <= 100));
      assert.ok(gps[EVOLVED] || gps[ASCENDED]);
    }
  }
});

test("un punto propio manda sobre el del catálogo", () => {
  const [stock, own] = buildSpots(island, [south, { ...south, id: 2, point_x: 50, point_y: 0 }], EVOLVED);
  assert.deepEqual(stock.at, stockSpotOf(island, south.name).at);
  assert.equal(stock.level, "Easy");
  assert.deepEqual(own.at, [50, 0]);
  assert.deepEqual(own.cloud, []);
  assert.deepEqual(Object.keys(own.gps), [EVOLVED]);
  assert.equal(ownPointOf({ point_x: 3 }), null);
  assert.deepEqual(ownPointOf({ point_x: 0, point_y: 0 }), [0, 0]);
});

test("un mapa con otra imagen no usa los puntos ni las coordenadas del catálogo", () => {
  const changed = { ...island, image_url: "https://example.test/otra.png" };
  assert.equal(stockSpotOf(changed, south.name), null);
  assert.equal(gpsAt(custom, [10, 10]), null);
  const [spot] = buildSpots(custom, [{ id: 9, name: "Puerto", point_x: 20, point_y: 30 }], EVOLVED);
  assert.deepEqual(spot, { id: 9, name: "Puerto", level: "", at: [20, 30], cloud: [], gps: {} });
  assert.ok(stockSpotOf({ ...island, image_url: null }, south.name));
});

test("Genesis Part 1 cambia de dificultad en Ascended", () => {
  const genesis = { name: "Genesis Part 1", game: EVOLVED, image_url: null };
  const zones = [{ id: 1, name: "Ocean", difficulty: "Hard" }];
  assert.equal(buildSpots(genesis, zones, EVOLVED)[0].level, "Hard");
  assert.equal(buildSpots(genesis, zones, ASCENDED)[0].level, "Easy");
});

test("las coordenadas salen de la posición en la imagen", () => {
  const rounded = (values) => values.map((value) => Math.round(value * 100) / 100);
  assert.deepEqual(rounded(gpsAt(island, [0, 0])), [-1.6, -1.25]);
  assert.deepEqual(rounded(gpsAt(island, [100, 100])), [101.4, 99.75]);
  assert.deepEqual(gpsAt({ name: "Astraeos", image_url: null }, [25, 75]), [75, 25]);
  assert.deepEqual(gpsAt({ name: "Dragontopia", image_url: null }, [25, 75]), [75, 25]);
});

test("los grupos siguen el orden de dificultad y omiten los vacíos", () => {
  const spots = ["Hard", "", "Easy", "Hard"].map((level, id) => ({ id, level }));
  assert.deepEqual(
    groupByLevel(spots).map((group) => [group.level, group.spots.map(({ id }) => id)]),
    [["Easy", [2]], ["Hard", [0, 3]], ["", [1]]]
  );
});

test("la zona más cercana respeta el alcance y las que no tienen punto", () => {
  const spots = [
    { id: 1, at: [10, 10], cloud: [[30, 10]] },
    { id: 2, at: [60, 60], cloud: [] },
    { id: 3, at: null, cloud: [] },
  ];
  assert.equal(nearestSpot(spots, [31, 10], 5).id, 1);
  assert.equal(nearestSpot(spots, [58, 60], 5).id, 2);
  assert.equal(nearestSpot(spots, [90, 90], 5), null);
});

test("las coordenadas casi iguales se juntan", () => {
  const near = { [ASCENDED]: [51, 40.5], [EVOLVED]: [50, 40] };
  const far = { [EVOLVED]: [50, 40], [ASCENDED]: [60, 40] };
  assert.deepEqual(coordinateGroups(near), [{ games: [EVOLVED, ASCENDED], lat: 50, lon: 40 }]);
  assert.deepEqual(coordinateGroups(far).map(({ games }) => games), [[EVOLVED], [ASCENDED]]);
  assert.deepEqual(coordinateGroups({}), []);
});

test("renombrar una zona del catálogo conserva su punto", () => {
  const stock = stockSpotOf(island, south.name).at;
  assert.deepEqual(pointToSave(island, { zone: south, name: "Playa", point: null }), stock);
  assert.equal(pointToSave(island, { zone: south, name: "South Zone 1", point: null }), null);
  assert.deepEqual(pointToSave(island, { zone: south, name: "Playa", point: [1, 2] }), [1, 2]);
  assert.equal(pointToSave(custom, { zone: null, name: "Puerto", point: null }), null);
});

test("la etiqueta y el acercamiento no se salen del mapa", () => {
  assert.deepEqual([2, 8, 50, 92, 97].map((x) => labelSide(x, 12)), ["first", "start", "middle", "end", "last"]);
  assert.equal(zoomTransform([50, 50], 1), "translate(0%, 0%) scale(1)");
  assert.equal(zoomTransform([0, 100], 2), "translate(0%, -100%) scale(2)");
});
