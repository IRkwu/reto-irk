import { requireDino } from "./catalog.js";
import { deleteRow, insertInto, selectPage, today, updateRow } from "./database.js";
import {
  fieldsOf,
  flag,
  integer,
  nullable,
  oneOf,
  readBody,
  readQuery,
  required,
  text,
  withDefault,
} from "./fields.js";
import { ApiError } from "./http.js";

const TONES = ["blood", "abyss", "forest", "canyon", "dunes", "nebula"];

const PLAYER = {
  name: required(text(100)),
  icon_url: nullable(text(500)),
  is_active: withDefault(flag, true),
  banner: nullable(fieldsOf({ tone: required(oneOf(TONES)), dino_id: nullable(integer()) })),
};

const FILTERS = { name: required(text(100)), is_active: required(flag) };

const PLAYERS = `
  SELECT p.*, b.tone AS banner_tone,
    d.id AS banner_dino_id, d.name AS banner_dino_name, d.image_url AS banner_dino_image_url
  FROM players p
  LEFT JOIN player_banners b ON b.player_id = p.id
  LEFT JOIN dinos d ON d.id = b.dino_id`;

export function toBanner(row) {
  if (!row.banner_tone) {
    return null;
  }
  return {
    tone: row.banner_tone,
    dino: row.banner_dino_id
      ? { id: row.banner_dino_id, name: row.banner_dino_name, image_url: row.banner_dino_image_url }
      : null,
  };
}

function toPlayer(row) {
  return {
    id: row.id,
    name: row.name,
    icon_url: row.icon_url,
    is_active: Boolean(row.is_active),
    banner: toBanner(row),
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

const selectByName = (db, name) => db.prepare(`${PLAYERS} WHERE p.name = ?`).bind(name);
const selectById = (db, id) => db.prepare(`${PLAYERS} WHERE p.id = ?`).bind(id);

export async function requirePlayer(db, id) {
  const player = await selectById(db, id).first();
  if (!player) {
    throw new ApiError(404, "Jugador no encontrado");
  }
  return player;
}

async function ensureFreeName(db, name, currentId = 0) {
  const found = await db.prepare("SELECT id FROM players WHERE name = ? AND id <> ?").bind(name, currentId).first();
  if (found) {
    throw new ApiError(409, "Ya existe un jugador con ese nombre");
  }
}

async function ensureBannerDino(db, banner) {
  if (banner?.dino_id) {
    await requireDino(db, banner.dino_id);
  }
}

function saveBanner(db, name, banner) {
  if (!banner) {
    return db.prepare("DELETE FROM player_banners WHERE player_id = (SELECT id FROM players WHERE name = ?)").bind(name);
  }
  return db
    .prepare(
      `INSERT INTO player_banners (player_id, tone, dino_id) SELECT id, ?, ? FROM players WHERE name = ?
      ON CONFLICT (player_id) DO UPDATE SET tone = excluded.tone, dino_id = excluded.dino_id`
    )
    .bind(banner.tone, banner.dino_id, name);
}

async function savePlayer(db, id, { banner, ...fields }) {
  const player = await requirePlayer(db, id);
  const name = fields.name ?? player.name;
  const statements = [updateRow(db, "players", id, { ...fields, updated_at: today() })];
  if (banner !== undefined) {
    statements.push(saveBanner(db, name, banner));
  }
  const saved = await db.batch([...statements, selectById(db, id)]);
  return toPlayer(saved.at(-1).results[0]);
}

export async function listPlayers({ db, query }) {
  const { filters, page } = readQuery(query, FILTERS);
  const { results } = await selectPage(db, PLAYERS, {
    conditions: [
      ["instr(lower(p.name), lower(?)) > 0", filters.name],
      ["p.is_active = ?", filters.is_active],
    ],
    order: "p.name COLLATE NOCASE, p.id",
    page,
  }).all();
  return results.map(toPlayer);
}

export async function getPlayer({ db, params: [id] }) {
  return toPlayer(await requirePlayer(db, id));
}

export async function createPlayer({ db, request }) {
  const { banner, ...fields } = await readBody(request, PLAYER);
  await ensureFreeName(db, fields.name);
  await ensureBannerDino(db, banner);
  const saved = await db.batch([
    insertInto(db, "players", fields),
    saveBanner(db, fields.name, banner),
    selectByName(db, fields.name),
  ]);
  return toPlayer(saved.at(-1).results[0]);
}

export async function updatePlayer({ db, request, params: [id] }) {
  const fields = await readBody(request, PLAYER, { isPatch: true });
  await requirePlayer(db, id);
  if (fields.name !== undefined) {
    await ensureFreeName(db, fields.name, id);
  }
  await ensureBannerDino(db, fields.banner);
  return savePlayer(db, id, fields);
}

export const activatePlayer = ({ db, params: [id] }) => savePlayer(db, id, { is_active: true });
export const deactivatePlayer = ({ db, params: [id] }) => savePlayer(db, id, { is_active: false });

export async function removePlayer({ db, params: [id] }) {
  await requirePlayer(db, id);
  const participation = await db.prepare("SELECT 1 FROM challenge_players WHERE player_id = ?").bind(id).first();
  if (participation) {
    throw new ApiError(400, "No se puede eliminar un jugador con participaciones en desafios");
  }
  await deleteRow(db, "players", id).run();
}
