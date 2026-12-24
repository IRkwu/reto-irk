import { SPAWN_SPOTS } from "../data/spawnSpots.js";
import { normalizeText } from "./listing.js";
import { usesStockImage } from "./mapImages.js";
import { splitZone, ZONE_LEVELS } from "./zones.js";

const EVOLVED = "ark_survival_evolved";
const ASCENDED = "ark_survival_ascended";
const GRID_EDGES = { left: -1.25, right: 99.75, top: -1.6, bottom: 101.4 };
const PLAIN_EDGES = { left: 0, right: 100, top: 0, bottom: 100 };
const PLAIN_MAPS = ["astraeos", "lostcolony"];
const MARK_RADIUS = 1.5;
const SAME_PLACE = 1.5;

function stockSpotsOf(map) {
  return usesStockImage(map) ? SPAWN_SPOTS[normalizeText(map.name)] : undefined;
}

export function stockSpotOf(map, zoneName) {
  return stockSpotsOf(map)?.[normalizeText(splitZone(zoneName).name)] || null;
}

export function gpsAt(map, [x, y]) {
  if (!stockSpotsOf(map)) {
    return null;
  }
  const edges = PLAIN_MAPS.includes(normalizeText(map.name)) ? PLAIN_EDGES : GRID_EDGES;
  return [
    edges.top + (y / 100) * (edges.bottom - edges.top),
    edges.left + (x / 100) * (edges.right - edges.left),
  ];
}

export function ownPointOf(zone) {
  const { point_x: x = null, point_y: y = null } = zone || {};
  return x === null || y === null ? null : [x, y];
}

function placeOf(map, zone) {
  const point = ownPointOf(zone);

  if (point) {
    const gps = gpsAt(map, point);
    return { at: point, cloud: [], gps: gps ? { [map.game]: gps } : {} };
  }
  return stockSpotOf(map, zone.name) || { at: null, cloud: [], gps: {} };
}

export function buildSpots(map, zones, game) {
  return zones.map((zone) => {
    const { name, level } = splitZone(zone.name);
    const ascendedLevel = game === ASCENDED && stockSpotOf(map, zone.name)?.ascendedLevel;
    const { at, cloud, gps } = placeOf(map, zone);
    return { id: zone.id, name, level: ascendedLevel || level, at, cloud, gps };
  });
}

export function groupByLevel(spots) {
  return [...ZONE_LEVELS, ""]
    .map((level) => ({ level, spots: spots.filter((spot) => spot.level === level) }))
    .filter((group) => group.spots.length);
}

export function nearestSpot(spots, [x, y], reach) {
  const distanceTo = (point) => Math.hypot(point[0] - x, point[1] - y);
  let nearest = null;
  let shortest = reach;

  for (const spot of spots) {
    if (spot.at) {
      const distance = Math.min(distanceTo(spot.at) - MARK_RADIUS, ...spot.cloud.map(distanceTo));
      if (distance < shortest) {
        nearest = spot;
        shortest = distance;
      }
    }
  }
  return nearest;
}

export function coordinateGroups(gps) {
  const groups = [EVOLVED, ASCENDED]
    .filter((game) => gps[game])
    .map((game) => ({ games: [game], lat: gps[game][0], lon: gps[game][1] }));
  const [first, second] = groups;

  if (
    second &&
    Math.abs(first.lat - second.lat) < SAME_PLACE &&
    Math.abs(first.lon - second.lon) < SAME_PLACE
  ) {
    return [{ ...first, games: [EVOLVED, ASCENDED] }];
  }
  return groups;
}

export function pointToSave(map, { zone, name, point }) {
  if (point) {
    return point;
  }
  const stock = zone && stockSpotOf(map, zone.name);
  return stock && !stockSpotOf(map, name) ? stock.at : null;
}

export function labelSide(x, half) {
  if (x < 5) {
    return "first";
  }
  if (x < half) {
    return "start";
  }
  if (x > 95) {
    return "last";
  }
  return x > 100 - half ? "end" : "middle";
}

export function zoomTransform(at, zoom) {
  const shift = (position) => Math.max((1 - zoom) * 100, Math.min(0, 50 - position * zoom));
  return `translate(${shift(at[0])}%, ${shift(at[1])}%) scale(${zoom})`;
}
