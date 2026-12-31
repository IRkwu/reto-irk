import { deleteRow, findRow, insertInto, selectPage, today, updateRow, withFlag } from "./database.js";
import { flag, integer, nullable, oneOf, readBody, readQuery, required, text, withDefault } from "./fields.js";
import { ApiError } from "./http.js";
import { EVOLVED, GAMES } from "./rules.js";

const ITEM = {
  name: required(text(150)),
  image_url: nullable(text(500)),
  game: withDefault(oneOf(GAMES), EVOLVED),
  is_active: withDefault(flag, true),
};

const FILTERS = {
  name: required(text(150)),
  search: required(text(150)),
  game: required(oneOf(GAMES)),
  is_active: required(flag),
  id_map: required(integer()),
  with_counts: required(flag),
};

const DINOS = {
  table: "dinos",
  missing: "Dino no encontrado",
  repeated: "Ya existe un dino con ese nombre",
  used: "No se puede eliminar el dino porque esta usado en retos o eventos",
  isUsed: `SELECT EXISTS (SELECT 1 FROM challenge_dino_assignments WHERE dino_id = ?1)
    OR EXISTS (SELECT 1 FROM challenge_events WHERE dino_id = ?1) AS is_used`,
  touch: () => ({ updated_at: today() }),
  counts: "",
};

const MAP_COUNTS = `,
  (SELECT COUNT(*) FROM spawn_zones z WHERE z.map_id = maps.id AND z.is_active = 1) AS zone_count,
  (SELECT COUNT(*) FROM dino_maps dm WHERE dm.map_id = maps.id AND dm.is_active = 1) AS dino_count,
  (SELECT COUNT(*) FROM dino_maps dm JOIN dinos d ON d.id = dm.dino_id
    WHERE dm.map_id = maps.id AND dm.is_active = 1 AND d.game = '${EVOLVED}') AS evolved_dino_count`;

const MAPS = {
  table: "maps",
  missing: "Mapa no encontrado",
  repeated: "Ya existe un mapa con ese nombre",
  used: "No se puede eliminar el mapa porque tiene retos asociados",
  isUsed: "SELECT EXISTS (SELECT 1 FROM challenges WHERE map_id = ?1) AS is_used",
  touch: () => ({}),
  counts: MAP_COUNTS,
};

async function requireItem(db, { table, missing }, id) {
  const item = await findRow(db, table, id);
  if (!item) {
    throw new ApiError(404, missing);
  }
  return item;
}

export const requireDino = (db, id) => requireItem(db, DINOS, id);
export const requireMap = (db, id) => requireItem(db, MAPS, id);

async function ensureFreeName(db, { table, repeated }, name, currentId = 0) {
  const { results } = await db.prepare(`SELECT name FROM ${table} WHERE id <> ?`).bind(currentId).all();
  const wanted = name.trim().toLowerCase();
  if (results.some((row) => row.name.toLowerCase() === wanted)) {
    throw new ApiError(409, repeated);
  }
}

function createItemRoutes(kind) {
  async function save(db, id, fields) {
    const item = await requireItem(db, kind, id);
    if (!Object.keys(fields).length) {
      return withFlag(item);
    }
    return withFlag(await updateRow(db, kind.table, id, { ...fields, ...kind.touch() }).first());
  }

  return {
    async list({ db, query }) {
      const { filters, page } = readQuery(query, FILTERS);
      if (filters.id_map !== undefined) {
        await requireMap(db, filters.id_map);
      }
      const counts = filters.with_counts ? kind.counts : "";
      const { results } = await selectPage(db, `SELECT *${counts} FROM ${kind.table}`, {
        conditions: [
          ["id IN (SELECT dino_id FROM dino_maps WHERE map_id = ? AND is_active = 1)", filters.id_map],
          ["is_active = ?", filters.is_active],
          ["instr(lower(name), lower(?)) > 0", filters.name],
          ["instr(lower(name), lower(?)) > 0", filters.search],
          ["game = ?", filters.game],
        ],
        order: "name COLLATE NOCASE, id",
        page,
      }).all();
      return results.map(withFlag);
    },

    async get({ db, params: [id] }) {
      return withFlag(await requireItem(db, kind, id));
    },

    async create({ db, request }) {
      const fields = await readBody(request, ITEM);
      await ensureFreeName(db, kind, fields.name);
      return withFlag(await insertInto(db, kind.table, fields).first());
    },

    async update({ db, request, params: [id] }) {
      const fields = await readBody(request, ITEM, { isPatch: true });
      await requireItem(db, kind, id);
      if (fields.name !== undefined) {
        await ensureFreeName(db, kind, fields.name, id);
      }
      return save(db, id, fields);
    },

    activate: ({ db, params: [id] }) => save(db, id, { is_active: true }),
    deactivate: ({ db, params: [id] }) => save(db, id, { is_active: false }),

    async remove({ db, params: [id] }) {
      await requireItem(db, kind, id);
      const { is_used: isUsed } = await db.prepare(kind.isUsed).bind(id).first();
      if (isUsed) {
        throw new ApiError(409, kind.used);
      }
      await deleteRow(db, kind.table, id).run();
    },
  };
}

export const dinos = createItemRoutes(DINOS);
export const maps = createItemRoutes(MAPS);

export async function linkDino({ db, params: [mapId, dinoId] }) {
  await requireMap(db, mapId);
  await requireDino(db, dinoId);
  return withFlag(
    await db
      .prepare(
        `INSERT INTO dino_maps (dino_id, map_id) VALUES (?, ?)
        ON CONFLICT (map_id, dino_id) DO UPDATE SET is_active = 1 RETURNING *`
      )
      .bind(dinoId, mapId)
      .first()
  );
}

export async function unlinkDino({ db, params: [mapId, dinoId] }) {
  const unlinked = await db
    .prepare("UPDATE dino_maps SET is_active = 0 WHERE map_id = ? AND dino_id = ? AND is_active = 1 RETURNING id")
    .bind(mapId, dinoId)
    .first();
  if (!unlinked) {
    throw new ApiError(404, "Relacion dino-mapa no encontrada");
  }
}
