import { requireMap } from "./catalog.js";
import { deleteRow, insertInto, now, selectPage, today, updateRow } from "./database.js";
import {
  integer,
  nullable,
  oneOf,
  readBody,
  readQuery,
  required,
  text,
  trimmedText,
  withDefault,
} from "./fields.js";
import { ApiError } from "./http.js";
import { EVOLVED, GAMES, isDinoInGame, MAX_DINOS_PER_PLAYER, MAX_PLAYERS, STATUSES } from "./rules.js";
import { requireZone } from "./zones.js";

const PLAYER_COUNT = integer({ min: 1, max: MAX_PLAYERS });

const NEW_CHALLENGE = {
  name: required(text(150)),
  map_id: required(integer()),
  game: withDefault(oneOf(GAMES), EVOLVED),
  spawn_zone_id: nullable(integer()),
  player_count: withDefault(PLAYER_COUNT, 1),
};

const CHALLENGE_CHANGES = {
  name: required(text(150)),
  map_id: required(integer()),
  spawn_zone_id: nullable(integer()),
  player_count: required(PLAYER_COUNT),
};

const CANCELLATION = { reason: nullable(trimmedText(120)) };

const FILTERS = {
  status: required(oneOf(STATUSES)),
  map_id: required(integer()),
  game: required(oneOf(GAMES)),
  spawn_zone_id: required(integer()),
};

const CHALLENGES = `
  SELECT c.id, c.name, c.map_id, c.game, c.spawn_zone_id, c.status, c.player_count, c.current_lives,
    (SELECT COUNT(*) FROM challenge_dino_assignments a WHERE a.challenge_id = c.id AND a.is_tamed = 1)
      AS completed_dinos_count,
    (SELECT COUNT(*) FROM challenge_dino_assignments a WHERE a.challenge_id = c.id) AS total_dinos_count,
    c.started_at, c.completed_at, c.created_at, c.updated_at
  FROM challenges c`;

const ROSTER = `
  SELECT cp.id, cp.position, cp.is_active, p.is_active AS is_profile_active, z.map_id AS zone_map_id,
    (SELECT COUNT(*) FROM challenge_dino_assignments a WHERE a.player_id = cp.id) AS dinos_count
  FROM challenge_players cp
  JOIN players p ON p.id = cp.player_id
  LEFT JOIN spawn_zones z ON z.id = cp.spawn_zone_id
  WHERE cp.challenge_id = ?
  ORDER BY cp.position`;

const ASSIGNED_DINOS = `
  SELECT a.player_id, d.game, d.is_active, dm.is_active AS is_on_map
  FROM challenge_dino_assignments a
  JOIN dinos d ON d.id = a.dino_id
  LEFT JOIN dino_maps dm ON dm.dino_id = a.dino_id AND dm.map_id = ?
  WHERE a.challenge_id = ?`;

export function selectChallenge(db, id) {
  return db.prepare(`${CHALLENGES} WHERE c.id = ?`).bind(id);
}

export async function requireChallenge(db, id) {
  const challenge = await selectChallenge(db, id).first();
  if (!challenge) {
    throw new ApiError(404, "Desafio no encontrado");
  }
  return challenge;
}

export function updateChallengeRow(db, id, fields) {
  return updateRow(db, "challenges", id, { ...fields, updated_at: today() });
}

export function syncDraftLives(db, id) {
  return db
    .prepare(
      `UPDATE challenges SET updated_at = ?,
        current_lives = (SELECT COUNT(*) FROM challenge_dino_assignments WHERE challenge_id = challenges.id)
      WHERE id = ? AND status = 'draft'`
    )
    .bind(today(), id);
}

export function insertEvent(db, challengeId, { type, playerId = null, dinoId = null, lives, message }) {
  return insertInto(db, "challenge_events", {
    challenge_id: challengeId,
    event_type: type,
    player_id: playerId,
    dino_id: dinoId,
    lives_after: lives,
    message,
    created_at: now(),
  });
}

export async function saveChallenge(db, id, statements) {
  const saved = await db.batch([...statements, selectChallenge(db, id)]);
  return saved.at(-1).results[0];
}

async function checkMapAndZone(db, { mapId, zoneId, game }) {
  const map = await requireMap(db, mapId);
  if (game === EVOLVED && map.game !== EVOLVED) {
    throw new ApiError(400, "Un desafio Evolved solo puede usar mapas Evolved");
  }
  if (zoneId !== null && (await requireZone(db, zoneId)).map_id !== mapId) {
    throw new ApiError(400, "La zona de spawn no pertenece al mapa indicado");
  }
}

async function readRoster(db, challenge, mapId, playerCount) {
  const [players, dinos] = (
    await db.batch([
      db.prepare(ROSTER).bind(challenge.id),
      db.prepare(ASSIGNED_DINOS).bind(mapId, challenge.id),
    ])
  ).map(({ results }) => results);

  if (players.some((player) => player.position > playerCount || (player.zone_map_id ?? mapId) !== mapId)) {
    throw new ApiError(400, "Posición o zona incompatible con el reto");
  }
  if (dinos.some((dino) => !dino.is_active || !dino.is_on_map || !isDinoInGame(challenge.game, dino.game))) {
    throw new ApiError(400, "Hay dinos incompatibles con el mapa o el juego");
  }
  return { players, dinos };
}

function checkReadyToStart({ players, dinos }, playerCount) {
  const active = players.filter((player) => player.is_active && player.is_profile_active);
  const activeIds = new Set(active.map((player) => player.id));
  if (active.length !== playerCount || dinos.some((dino) => !activeIds.has(dino.player_id))) {
    throw new ApiError(400, "Revisa los jugadores activos y sus asignaciones");
  }
  const wrong = active.find((player) => player.dinos_count < 1 || player.dinos_count > MAX_DINOS_PER_PLAYER);
  if (wrong) {
    throw new ApiError(400, `Revisa la cantidad de dinos del jugador ${wrong.position}`);
  }
}

export async function listChallenges({ db, query }) {
  const { filters, page } = readQuery(query, FILTERS);
  const { results } = await selectPage(db, CHALLENGES, {
    conditions: Object.keys(FILTERS).map((name) => [`c.${name} = ?`, filters[name]]),
    order: "c.created_at DESC, c.id DESC",
    page,
  }).all();
  return results;
}

export const getChallenge = ({ db, params: [id] }) => requireChallenge(db, id);

export async function createChallenge({ db, request }) {
  const fields = await readBody(request, NEW_CHALLENGE);
  await checkMapAndZone(db, { mapId: fields.map_id, zoneId: fields.spawn_zone_id, game: fields.game });
  const { id } = await insertInto(db, "challenges", fields).first();
  return requireChallenge(db, id);
}

export async function updateChallenge({ db, live, request, params: [id] }) {
  const fields = await readBody(request, CHALLENGE_CHANGES, { isPatch: true, isStrict: true });
  const challenge = await requireChallenge(db, id);
  if (challenge.status === "completed" || challenge.status === "cancelled") {
    throw new ApiError(400, "No se puede editar un desafio completado o cancelado");
  }

  const isStructural = fields.map_id !== undefined || fields.player_count !== undefined;
  if (isStructural && challenge.status !== "draft") {
    throw new ApiError(400, "Solo se cambia la estructura en borrador");
  }

  const next = { ...challenge, ...fields };
  await checkMapAndZone(db, { mapId: next.map_id, zoneId: next.spawn_zone_id, game: challenge.game });
  if (isStructural) {
    await readRoster(db, challenge, next.map_id, next.player_count);
  }
  const updated = await saveChallenge(db, id, [updateChallengeRow(db, id, fields)]);
  if (Object.keys(fields).length) {
    live.notifyChallenge(id, "challenge_updated");
  }
  return updated;
}

export async function startChallenge({ db, live, params: [id] }) {
  const challenge = await requireChallenge(db, id);
  if (challenge.status === "active") {
    return challenge;
  }
  if (challenge.status !== "draft") {
    throw new ApiError(400, "No se puede iniciar un desafio finalizado o cancelado");
  }

  await checkMapAndZone(db, { mapId: challenge.map_id, zoneId: challenge.spawn_zone_id, game: challenge.game });
  const roster = await readRoster(db, challenge, challenge.map_id, challenge.player_count);
  checkReadyToStart(roster, challenge.player_count);

  const lives = roster.dinos.length;
  const started = await saveChallenge(db, id, [
    updateChallengeRow(db, id, { status: "active", started_at: now(), current_lives: lives }),
    insertEvent(db, id, { type: "challenge_started", lives, message: "Desafio iniciado" }),
  ]);
  live.notifyChallenge(id, "challenge_started");
  return started;
}

export async function completeChallenge({ db, live, params: [id] }) {
  const challenge = await requireChallenge(db, id);
  if (challenge.status === "cancelled") {
    throw new ApiError(400, "No se puede completar un desafio cancelado");
  }
  if (challenge.status === "completed") {
    return challenge;
  }

  const { total_dinos_count: total, completed_dinos_count: tamed } = challenge;
  if (challenge.status !== "active" || !total || tamed !== total) {
    throw new ApiError(400, "El reto debe estar activo y todos sus dinos tameados");
  }

  const completed = await saveChallenge(db, id, [
    updateChallengeRow(db, id, { status: "completed", completed_at: now() }),
    insertEvent(db, id, {
      type: "challenge_completed",
      lives: challenge.current_lives,
      message: "Desafio completado",
    }),
  ]);
  live.notifyChallenge(id, "challenge_completed");
  return completed;
}

export async function cancelChallenge({ db, live, request, params: [id] }) {
  const { reason } = await readBody(request, CANCELLATION, { isStrict: true, isOptional: true });
  const challenge = await requireChallenge(db, id);
  if (challenge.status === "completed") {
    throw new ApiError(400, "No se puede cancelar un desafio completado");
  }
  if (challenge.status === "cancelled") {
    return challenge;
  }

  const cancelled = await saveChallenge(db, id, [
    updateChallengeRow(db, id, { status: "cancelled", completed_at: now() }),
    insertEvent(db, id, {
      type: "challenge_cancelled",
      lives: challenge.current_lives,
      message: reason || "Desafio cancelado",
    }),
  ]);
  live.notifyChallenge(id, "challenge_cancelled");
  return cancelled;
}

export async function removeChallenge({ db, params: [id] }) {
  await requireChallenge(db, id);
  await deleteRow(db, "challenges", id).run();
}
