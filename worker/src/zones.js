import { requireMap } from "./catalog.js";
import { deleteRow, findRow, insertInto, selectPage, updateRow, withFlag } from "./database.js";
import { flag, invalid, nullable, oneOf, percent, readBody, readQuery, required, text, withDefault } from "./fields.js";
import { ApiError } from "./http.js";
import { DIFFICULTIES } from "./rules.js";

const ZONE = {
  name: required(text(150)),
  difficulty: nullable(oneOf(DIFFICULTIES)),
  is_active: withDefault(flag, true),
  point_x: nullable(percent),
  point_y: nullable(percent),
};

const FILTERS = { is_active: required(flag), search: required(text(150)) };

const IS_USED = `SELECT EXISTS (SELECT 1 FROM challenges WHERE spawn_zone_id = ?1)
  OR EXISTS (SELECT 1 FROM challenge_players WHERE spawn_zone_id = ?1) AS is_used`;

const hasNumber = (value) => value !== undefined && value !== null;

async function readZone(request, options) {
  const fields = await readBody(request, ZONE, options);
  const isHalfSent = (fields.point_x === undefined) !== (fields.point_y === undefined);
  if (isHalfSent || hasNumber(fields.point_x) !== hasNumber(fields.point_y)) {
    throw invalid("point_x", "El punto necesita las dos coordenadas");
  }
  return fields;
}

export async function requireZone(db, zoneId) {
  const zone = await findRow(db, "spawn_zones", zoneId);
  if (!zone) {
    throw new ApiError(404, "Zona de spawn no encontrada");
  }
  return zone;
}

async function requireZoneOfMap(db, mapId, zoneId) {
  await requireMap(db, mapId);
  const zone = await requireZone(db, zoneId);
  if (zone.map_id !== mapId) {
    throw new ApiError(404, "Zona de spawn no encontrada");
  }
  return zone;
}

export async function listZones({ db, query, params: [mapId] }) {
  const { filters, page } = readQuery(query, FILTERS);
  await requireMap(db, mapId);
  const { results } = await selectPage(db, "SELECT * FROM spawn_zones", {
    conditions: [
      ["map_id = ?", mapId],
      ["is_active = ?", filters.is_active],
      ["instr(lower(name), lower(?)) > 0", filters.search],
    ],
    order: "name COLLATE NOCASE, id",
    page,
  }).all();
  return results.map(withFlag);
}

export async function createZone({ db, request, params: [mapId] }) {
  const fields = await readZone(request);
  await requireMap(db, mapId);
  return withFlag(await insertInto(db, "spawn_zones", { map_id: mapId, ...fields }).first());
}

export async function updateZone({ db, request, params: [mapId, zoneId] }) {
  const fields = await readZone(request, { isPatch: true });
  const zone = await requireZoneOfMap(db, mapId, zoneId);
  if (!Object.keys(fields).length) {
    return withFlag(zone);
  }
  return withFlag(await updateRow(db, "spawn_zones", zoneId, fields).first());
}

export async function removeZone({ db, params: [mapId, zoneId] }) {
  await requireZoneOfMap(db, mapId, zoneId);
  const { is_used: isUsed } = await db.prepare(IS_USED).bind(zoneId).first();
  if (isUsed) {
    throw new ApiError(409, "No se puede eliminar la zona porque esta asignada a un reto o jugador");
  }
  await deleteRow(db, "spawn_zones", zoneId).run();
}
