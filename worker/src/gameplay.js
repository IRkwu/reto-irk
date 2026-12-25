import { requireOpen, ROULETTE_CLOSED } from "./assignments.js";
import { requireDino } from "./catalog.js";
import { insertEvent, requireChallenge, saveChallenge, updateChallengeRow } from "./challenges.js";
import { selectPage, withFlag } from "./database.js";
import { integer, nullable, oneOf, readBody, readQuery, required, text } from "./fields.js";
import { ApiError } from "./http.js";
import { requireParticipant } from "./roster.js";
import { EVENT_TYPES, isDinoInGame } from "./rules.js";

const LIVES_CHANGE = {
  player_id: nullable(integer()),
  dino_id: nullable(integer()),
  message: nullable(text(500)),
};

const EVENT_FILTERS = {
  event_type: required(oneOf(EVENT_TYPES)),
  player_id: required(integer()),
  dino_id: required(integer()),
};

const ROULETTE_DINOS = `
  SELECT d.* FROM dino_maps dm
  JOIN dinos d ON d.id = dm.dino_id
  WHERE dm.map_id = ? AND dm.is_active = 1 AND d.is_active = 1
    AND NOT EXISTS (
      SELECT 1 FROM challenge_dino_assignments a WHERE a.challenge_id = ? AND a.dino_id = d.id
    )
  ORDER BY d.name COLLATE NOCASE, d.id`;

async function changeLives({ db, live, request, params: [challengeId] }, { type, change, message }) {
  const fields = await readBody(request, LIVES_CHANGE);
  const challenge = await requireChallenge(db, challengeId);
  if (challenge.status !== "active") {
    throw new ApiError(400, "Solo se puede modificar gameplay mientras el desafio esta activo");
  }
  if (fields.player_id !== null) {
    await requireParticipant(db, challengeId, fields.player_id);
  }
  if (fields.dino_id !== null) {
    await requireDino(db, fields.dino_id);
  }

  const lives = challenge.current_lives + change;
  if (lives < 0) {
    throw new ApiError(400, "El desafio ya no tiene vidas disponibles");
  }
  const saved = await saveChallenge(db, challengeId, [
    updateChallengeRow(db, challengeId, { current_lives: lives }),
    insertEvent(db, challengeId, {
      type,
      playerId: fields.player_id,
      dinoId: fields.dino_id,
      lives,
      message: fields.message || message,
    }),
  ]);
  live.notifyChallenge(challengeId, type, { current_lives: lives });
  return saved;
}

export const increaseLives = (context) =>
  changeLives(context, { type: "life_increased", change: 1, message: "Vida agregada" });

export const decreaseLives = (context) =>
  changeLives(context, { type: "life_decreased", change: -1, message: "Vida descontada" });

export async function listEvents({ db, query, params: [challengeId] }) {
  const { filters, page } = readQuery(query, EVENT_FILTERS);
  await requireChallenge(db, challengeId);
  const { results } = await selectPage(db, "SELECT * FROM challenge_events", {
    conditions: [
      ["challenge_id = ?", challengeId],
      ...Object.keys(EVENT_FILTERS).map((name) => [`${name} = ?`, filters[name]]),
    ],
    order: "created_at DESC, id DESC",
    page,
  }).all();
  return results;
}

async function readRouletteDinos(db, challenge) {
  const { results } = await db.prepare(ROULETTE_DINOS).bind(challenge.map_id, challenge.id).all();
  return results.filter((dino) => isDinoInGame(challenge.game, dino.game)).map(withFlag);
}

export async function listRouletteDinos({ db, params: [challengeId] }) {
  return readRouletteDinos(db, await requireChallenge(db, challengeId));
}

export async function rollRoulette({ db, params: [challengeId] }) {
  const challenge = await requireChallenge(db, challengeId);
  requireOpen(challenge, ROULETTE_CLOSED);
  const dinos = await readRouletteDinos(db, challenge);
  if (!dinos.length) {
    throw new ApiError(404, "No hay dinos disponibles para la ruleta");
  }
  return { dino: dinos[Math.floor(Math.random() * dinos.length)] };
}
