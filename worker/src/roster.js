import { requireChallenge, syncDraftLives } from "./challenges.js";
import { deleteRow, insertInto, updateRow } from "./database.js";
import { flag, integer, nullable, readBody, readQuery, required, withDefault } from "./fields.js";
import { ApiError } from "./http.js";
import { requirePlayer, toBanner } from "./players.js";
import { MAX_PLAYERS } from "./rules.js";
import { requireZone } from "./zones.js";

const POSITION = integer({ min: 1, max: MAX_PLAYERS });

const PARTICIPANT = {
  player_id: required(integer()),
  spawn_zone_id: nullable(integer()),
  position: required(POSITION),
  is_active: withDefault(flag, true),
};

const ACTIVATION = { is_active: required(flag) };

const PARTICIPANTS = `
  SELECT cp.id, cp.challenge_id, cp.player_id, cp.spawn_zone_id, cp.position, cp.is_active,
    p.name AS player_name, p.icon_url AS player_icon_url, p.is_active AS player_is_active,
    p.created_at AS player_created_at, p.updated_at AS player_updated_at,
    b.tone AS banner_tone,
    bd.id AS banner_dino_id, bd.name AS banner_dino_name, bd.image_url AS banner_dino_image_url,
    z.map_id AS zone_map_id, z.name AS zone_name, z.difficulty AS zone_difficulty,
    z.is_active AS zone_is_active, z.point_x AS zone_point_x, z.point_y AS zone_point_y
  FROM challenge_players cp
  JOIN players p ON p.id = cp.player_id
  LEFT JOIN player_banners b ON b.player_id = p.id
  LEFT JOIN dinos bd ON bd.id = b.dino_id
  LEFT JOIN spawn_zones z ON z.id = cp.spawn_zone_id
  WHERE cp.challenge_id = ?
  ORDER BY cp.position`;

function toZone(row) {
  if (!row.spawn_zone_id) {
    return null;
  }
  return {
    id: row.spawn_zone_id,
    map_id: row.zone_map_id,
    name: row.zone_name,
    difficulty: row.zone_difficulty,
    is_active: Boolean(row.zone_is_active),
    point_x: row.zone_point_x,
    point_y: row.zone_point_y,
  };
}

export function selectParticipants(db, challengeId) {
  return db.prepare(PARTICIPANTS).bind(challengeId);
}

export function toParticipant(row) {
  return {
    id: row.id,
    challenge_id: row.challenge_id,
    player_id: row.player_id,
    player: {
      id: row.player_id,
      name: row.player_name,
      icon_url: row.player_icon_url,
      is_active: Boolean(row.player_is_active),
      banner: toBanner(row),
      created_at: row.player_created_at,
      updated_at: row.player_updated_at,
    },
    spawn_zone_id: row.spawn_zone_id,
    spawn_zone: toZone(row),
    position: row.position,
    is_active: Boolean(row.is_active),
  };
}

export async function requireParticipant(db, challengeId, participantId) {
  const participant = await db
    .prepare("SELECT * FROM challenge_players WHERE id = ? AND challenge_id = ?")
    .bind(participantId, challengeId)
    .first();
  if (!participant) {
    throw new ApiError(404, "Jugador no encontrado en este desafio");
  }
  return participant;
}

function requireDraft(challenge) {
  if (challenge.status !== "draft") {
    throw new ApiError(400, "Solo se pueden editar jugadores mientras el desafio este en borrador");
  }
}

function checkEditableFields(challenge, fields) {
  if (challenge.status === "draft") {
    return;
  }
  if (challenge.status !== "active") {
    throw new ApiError(400, "No se pueden editar jugadores de un desafio finalizado");
  }
  if (Object.keys(fields).some((name) => name !== "spawn_zone_id")) {
    throw new ApiError(400, "En un desafio activo solo se puede editar la zona de spawn");
  }
  if (fields.spawn_zone_id !== undefined && challenge.completed_dinos_count === challenge.total_dinos_count) {
    throw new ApiError(409, "Todos los dinos estan tameados. Desmarca uno antes de cambiar la zona");
  }
}

async function checkFields(db, challenge, { position, player_id: playerId, spawn_zone_id: zoneId }, currentId = 0) {
  if (position > challenge.player_count) {
    throw new ApiError(400, "La posicion supera la cantidad de jugadores del desafio");
  }
  if (playerId !== undefined && !(await requirePlayer(db, playerId)).is_active) {
    throw new ApiError(400, "El jugador esta inactivo");
  }
  if (zoneId && (await requireZone(db, zoneId)).map_id !== challenge.map_id) {
    throw new ApiError(400, "La zona de spawn no pertenece al mapa del desafio");
  }

  const { results } = await db
    .prepare("SELECT player_id, spawn_zone_id, position FROM challenge_players WHERE challenge_id = ? AND id <> ?")
    .bind(challenge.id, currentId)
    .all();
  if (zoneId && results.some((other) => other.spawn_zone_id === zoneId)) {
    throw new ApiError(409, "La zona de spawn ya esta asignada a otro jugador");
  }
  if (results.some((other) => other.player_id === playerId)) {
    throw new ApiError(409, "El jugador ya esta asignado a este desafio");
  }
  if (results.some((other) => other.position === position)) {
    throw new ApiError(409, "Ya existe un jugador en esa posicion");
  }
}

async function saveParticipant(db, challengeId, statement) {
  const [saved, participants] = await db.batch([statement, selectParticipants(db, challengeId)]);
  return toParticipant(participants.results.find((row) => row.id === saved.results[0].id));
}

export async function listParticipants({ db, query, params: [challengeId] }) {
  const { filters } = readQuery(query, ACTIVATION);
  await requireChallenge(db, challengeId);
  const { results } = await selectParticipants(db, challengeId).all();
  return results
    .map(toParticipant)
    .filter((participant) => filters.is_active === undefined || participant.is_active === filters.is_active);
}

export async function createParticipant({ db, live, request, params: [challengeId] }) {
  const fields = await readBody(request, PARTICIPANT);
  const challenge = await requireChallenge(db, challengeId);
  requireDraft(challenge);
  await checkFields(db, challenge, fields);
  const participant = await saveParticipant(
    db,
    challengeId,
    insertInto(db, "challenge_players", { challenge_id: challengeId, ...fields })
  );
  live.notifyChallenge(challengeId, "player_created");
  return participant;
}

export async function updateParticipant({ db, live, request, params: [challengeId, participantId] }) {
  const fields = await readBody(request, PARTICIPANT, { isPatch: true, isStrict: true });
  const challenge = await requireChallenge(db, challengeId);
  await requireParticipant(db, challengeId, participantId);
  checkEditableFields(challenge, fields);
  await checkFields(db, challenge, fields, participantId);
  const participant = await saveParticipant(
    db,
    challengeId,
    updateRow(db, "challenge_players", participantId, { id: participantId, ...fields })
  );
  live.notifyChallenge(challengeId, "player_updated");
  return participant;
}

export async function activateParticipant({ db, live, request, params: [challengeId, participantId] }) {
  const fields = await readBody(request, ACTIVATION);
  requireDraft(await requireChallenge(db, challengeId));
  await requireParticipant(db, challengeId, participantId);
  const participant = await saveParticipant(
    db,
    challengeId,
    updateRow(db, "challenge_players", participantId, fields)
  );
  live.notifyChallenge(challengeId, "player_active_changed");
  return participant;
}

export async function removeParticipant({ db, live, params: [challengeId, participantId] }) {
  requireDraft(await requireChallenge(db, challengeId));
  await requireParticipant(db, challengeId, participantId);
  await db.batch([deleteRow(db, "challenge_players", participantId), syncDraftLives(db, challengeId)]);
  live.notifyChallenge(challengeId, "player_deleted");
}
