import {
  insertEvent,
  requireChallenge,
  syncDraftLives,
  updateChallengeRow,
} from "./challenges.js";
import { byId, deleteRow, insertInto, now, updateRow } from "./database.js";
import { flag, integer, nullable, readBody, readQuery, required } from "./fields.js";
import { ApiError } from "./http.js";
import { requireParticipant, selectParticipants, toParticipant } from "./roster.js";
import { isDinoInGame, MAX_DINOS_PER_PLAYER } from "./rules.js";

const ASSIGNMENT = { player_id: required(integer()), dino_id: required(integer()) };
const FILTERS = { ...ASSIGNMENT, is_tamed: required(flag) };
const TAMER = { player_id: nullable(integer()) };

const NOT_EDITABLE = "Solo se pueden editar asignaciones mientras el desafio esta en borrador o activo";
export const ROULETTE_CLOSED = "La ruleta solo se puede usar mientras el desafio esta en borrador o activo";

const ASSIGNMENTS = `
  SELECT a.id, a.challenge_id, a.player_id, a.dino_id, a.is_tamed, a.tamed_by_player_id, a.tamed_at, a.created_at,
    d.name AS dino_name, d.image_url AS dino_image_url, d.game AS dino_game, d.is_active AS dino_is_active,
    d.created_at AS dino_created_at, d.updated_at AS dino_updated_at
  FROM challenge_dino_assignments a
  JOIN dinos d ON d.id = a.dino_id
  WHERE a.challenge_id = ?`;

const DINO_ON_MAP = `
  SELECT d.game, d.is_active, dm.is_active AS is_on_map,
    EXISTS (SELECT 1 FROM challenge_dino_assignments a WHERE a.challenge_id = ? AND a.dino_id = d.id AND a.id <> ?)
      AS is_taken
  FROM dinos d
  LEFT JOIN dino_maps dm ON dm.dino_id = d.id AND dm.map_id = ?
  WHERE d.id = ?`;

function toAssignment(row, participants) {
  return {
    id: row.id,
    challenge_id: row.challenge_id,
    player_id: row.player_id,
    player: participants.get(row.player_id) ?? null,
    dino_id: row.dino_id,
    dino: {
      id: row.dino_id,
      name: row.dino_name,
      image_url: row.dino_image_url,
      game: row.dino_game,
      is_active: Boolean(row.dino_is_active),
      created_at: row.dino_created_at,
      updated_at: row.dino_updated_at,
    },
    is_tamed: Boolean(row.is_tamed),
    tamed_by_player_id: row.tamed_by_player_id,
    tamed_by_player: participants.get(row.tamed_by_player_id) ?? null,
    tamed_at: row.tamed_at,
    created_at: row.created_at,
  };
}

function toAssignments(assignments, participants) {
  const participantsById = byId(participants.results.map(toParticipant));
  return assignments.results.map((row) => toAssignment(row, participantsById));
}

async function requireAssignment(db, challengeId, assignmentId) {
  const assignment = await db
    .prepare("SELECT * FROM challenge_dino_assignments WHERE id = ? AND challenge_id = ?")
    .bind(assignmentId, challengeId)
    .first();
  if (!assignment) {
    throw new ApiError(404, "Asignacion no encontrada en este desafio");
  }
  return assignment;
}

export function requireOpen(challenge, message) {
  if (challenge.status !== "draft" && challenge.status !== "active") {
    throw new ApiError(400, message);
  }
}

function requireActive(challenge) {
  if (challenge.status !== "active") {
    throw new ApiError(400, "Solo se pueden actualizar dinos mientras el desafio esta activo");
  }
}

function requirePending(assignment) {
  if (assignment.is_tamed) {
    throw new ApiError(400, "No se puede editar un dino completado");
  }
}

async function requireFreePlace(db, participantId) {
  const { total } = await db
    .prepare("SELECT COUNT(*) AS total FROM challenge_dino_assignments WHERE player_id = ?")
    .bind(participantId)
    .first();
  if (total >= MAX_DINOS_PER_PLAYER) {
    throw new ApiError(400, "Un jugador no puede tener mas de 20 dinos asignados");
  }
}

async function requireActiveParticipant(db, challengeId, participantId) {
  if (!(await requireParticipant(db, challengeId, participantId)).is_active) {
    throw new ApiError(400, "No se pueden asignar dinos a un jugador inactivo");
  }
}

async function checkDino(db, challenge, dinoId, currentId = 0) {
  const dino = await db.prepare(DINO_ON_MAP).bind(challenge.id, currentId, challenge.map_id, dinoId).first();
  if (!dino) {
    throw new ApiError(404, "Dino no encontrado");
  }
  if (!dino.is_active || !dino.is_on_map) {
    throw new ApiError(400, "El dino no esta disponible para el mapa del desafio");
  }
  if (!isDinoInGame(challenge.game, dino.game)) {
    throw new ApiError(400, "El dino no esta disponible para el juego del desafio");
  }
  if (dino.is_taken) {
    throw new ApiError(409, "El dino ya esta asignado en este desafio");
  }
}

async function saveAssignment(db, challengeId, dinoId, statements) {
  const saved = await db.batch([
    ...statements,
    db.prepare(`${ASSIGNMENTS} AND a.dino_id = ?`).bind(challengeId, dinoId),
    selectParticipants(db, challengeId),
  ]);
  return toAssignments(saved.at(-2), saved.at(-1))[0];
}

export async function listAssignments({ db, query, params: [challengeId] }) {
  const { filters } = readQuery(query, FILTERS);
  const conditions = Object.keys(filters).map((name) => ` AND a.${name} = ?`);
  const [challenge, assignments, participants] = await db.batch([
    db.prepare("SELECT id FROM challenges WHERE id = ?").bind(challengeId),
    db
      .prepare(`${ASSIGNMENTS}${conditions.join("")} ORDER BY a.id`)
      .bind(challengeId, ...Object.values(filters)),
    selectParticipants(db, challengeId),
  ]);
  if (!challenge.results.length) {
    throw new ApiError(404, "Desafio no encontrado");
  }
  return toAssignments(assignments, participants);
}

async function assignDino({ db, live, request, params: [challengeId] }, closedMessage) {
  const fields = await readBody(request, ASSIGNMENT, { isStrict: true });
  const challenge = await requireChallenge(db, challengeId);
  requireOpen(challenge, closedMessage);
  if (challenge.status === "active" && challenge.completed_dinos_count === challenge.total_dinos_count) {
    throw new ApiError(409, "Todos los dinos estan tameados. Desmarca uno antes de agregar otro");
  }
  await requireActiveParticipant(db, challengeId, fields.player_id);
  await requireFreePlace(db, fields.player_id);
  await checkDino(db, challenge, fields.dino_id);

  const assignment = await saveAssignment(db, challengeId, fields.dino_id, [
    insertInto(db, "challenge_dino_assignments", { challenge_id: challengeId, ...fields }),
    syncDraftLives(db, challengeId),
  ]);
  live.notifyChallenge(challengeId, "assignment_created");
  return assignment;
}

export const createAssignment = (context) => assignDino(context, NOT_EDITABLE);

export async function assignFromRoulette(context) {
  return { assignment: await assignDino(context, ROULETTE_CLOSED) };
}

export async function updateAssignment({ db, live, request, params: [challengeId, assignmentId] }) {
  const fields = await readBody(request, ASSIGNMENT, { isPatch: true, isStrict: true });
  const challenge = await requireChallenge(db, challengeId);
  requireOpen(challenge, NOT_EDITABLE);
  const assignment = await requireAssignment(db, challengeId, assignmentId);
  requirePending(assignment);

  const next = { player_id: assignment.player_id, dino_id: assignment.dino_id, ...fields };
  await requireActiveParticipant(db, challengeId, next.player_id);
  await checkDino(db, challenge, next.dino_id, assignmentId);
  if (next.player_id !== assignment.player_id) {
    await requireFreePlace(db, next.player_id);
  }

  const saved = await saveAssignment(db, challengeId, next.dino_id, [
    updateRow(db, "challenge_dino_assignments", assignmentId, next),
  ]);
  live.notifyChallenge(challengeId, "assignment_updated");
  return saved;
}

export async function tameAssignment({ db, live, request, params: [challengeId, assignmentId] }) {
  const { player_id: chosenId } = await readBody(request, TAMER, { isOptional: true });
  const challenge = await requireChallenge(db, challengeId);
  requireActive(challenge);
  const assignment = await requireAssignment(db, challengeId, assignmentId);
  requirePending(assignment);
  const tamerId = chosenId ?? assignment.player_id;
  await requireParticipant(db, challengeId, tamerId);

  const lives = challenge.current_lives + 1;
  const saved = await saveAssignment(db, challengeId, assignment.dino_id, [
    updateRow(db, "challenge_dino_assignments", assignmentId, {
      is_tamed: true,
      tamed_by_player_id: tamerId,
      tamed_at: now(),
    }),
    updateChallengeRow(db, challengeId, { current_lives: lives }),
    insertEvent(db, challengeId, {
      type: "dino_tamed",
      playerId: tamerId,
      dinoId: assignment.dino_id,
      lives,
      message: "Dino tameado",
    }),
  ]);
  live.notifyChallenge(challengeId, "dino_tamed", { current_lives: lives });
  return saved;
}

export async function untameAssignment({ db, live, params: [challengeId, assignmentId] }) {
  const challenge = await requireChallenge(db, challengeId);
  requireActive(challenge);
  const assignment = await requireAssignment(db, challengeId, assignmentId);
  if (!assignment.is_tamed) {
    throw new ApiError(400, "El dino no está tameado");
  }

  const lives = Math.max(challenge.current_lives - 1, 0);
  const saved = await saveAssignment(db, challengeId, assignment.dino_id, [
    updateRow(db, "challenge_dino_assignments", assignmentId, {
      is_tamed: false,
      tamed_by_player_id: null,
      tamed_at: null,
    }),
    updateChallengeRow(db, challengeId, { current_lives: lives }),
    insertEvent(db, challengeId, {
      type: "dino_untamed",
      playerId: assignment.tamed_by_player_id ?? assignment.player_id,
      dinoId: assignment.dino_id,
      lives,
      message: "Dino marcado como no tameado",
    }),
  ]);
  live.notifyChallenge(challengeId, "dino_untamed", { current_lives: lives });
  return saved;
}

export async function removeAssignment({ db, live, params: [challengeId, assignmentId] }) {
  const challenge = await requireChallenge(db, challengeId);
  requireOpen(challenge, NOT_EDITABLE);
  requirePending(await requireAssignment(db, challengeId, assignmentId));
  if (challenge.status === "active" && challenge.total_dinos_count - challenge.completed_dinos_count <= 1) {
    throw new ApiError(409, "Agrega otro dino pendiente antes de quitar el último");
  }
  await db.batch([
    deleteRow(db, "challenge_dino_assignments", assignmentId),
    syncDraftLives(db, challengeId),
  ]);
  live.notifyChallenge(challengeId, "assignment_deleted");
}
