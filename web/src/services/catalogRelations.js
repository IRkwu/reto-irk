import { listAll, mapWithLimit } from "../utils/listing.js";
import { dinoService } from "./dinoService";
import { spawnZoneService } from "./mapService";

const MAX_AGE_MS = 5 * 60 * 1000;
const cache = new Map();

export function loadMapRelations(mapId) {
  const cached = cache.get(mapId);

  if (cached && Date.now() - cached.loadedAt < MAX_AGE_MS) {
    return cached.request;
  }

  const request = Promise.all([
    listAll((query) => spawnZoneService.list(mapId, query), { is_active: true }),
    listAll((query) => dinoService.list(query), { id_map: mapId }),
  ]).then(([zones, dinos]) => ({ zones, dinos }));
  const entry = { request, loadedAt: Date.now() };

  cache.set(mapId, entry);
  request.catch(() => {
    if (cache.get(mapId) === entry) {
      cache.delete(mapId);
    }
  });
  return request;
}

export function forgetMapRelations(mapId) {
  if (mapId === undefined) {
    cache.clear();
    return;
  }
  cache.delete(mapId);
}

export async function loadAllMapRelations(maps) {
  const pairs = await mapWithLimit(maps, 4, async (map) => [
    map.id,
    await loadMapRelations(map.id).catch(() => null),
  ]);
  return new Map(pairs);
}
