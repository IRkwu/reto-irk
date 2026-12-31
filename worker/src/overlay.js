import { byId } from "./database.js";
import { ApiError } from "./http.js";
import { selectParticipants } from "./roster.js";

const RECENT_TAMES = 5;
const RECENT_EVENTS = 20;

const CHALLENGE = `
  SELECT c.id, c.name, c.current_lives, c.map_id, c.spawn_zone_id,
    m.name AS map_name, m.image_url AS map_image_url, z.name AS zone_name
  FROM challenges c
  JOIN maps m ON m.id = c.map_id
  LEFT JOIN spawn_zones z ON z.id = c.spawn_zone_id
  WHERE c.id = ?`;

const ASSIGNMENTS = `
  SELECT a.id, a.player_id, a.dino_id, a.is_tamed, a.tamed_by_player_id, a.tamed_at,
    d.name AS dino_name, d.image_url AS dino_image_url
  FROM challenge_dino_assignments a
  JOIN dinos d ON d.id = a.dino_id
  WHERE a.challenge_id = ?
  ORDER BY a.id`;

const EVENT_COLUMNS = `
  SELECT e.id, e.event_type, e.player_id, e.dino_id, e.lives_after, e.message, e.created_at,
    d.name AS dino_name, d.image_url AS dino_image_url
  FROM challenge_events e
  LEFT JOIN dinos d ON d.id = e.dino_id
  WHERE e.challenge_id = ?`;

const NEWEST_FIRST = "ORDER BY e.created_at DESC, e.id DESC LIMIT ?";

const STARTING_LIVES = `
  SELECT lives_after FROM challenge_events
  WHERE challenge_id = ? AND event_type = 'challenge_started'
  ORDER BY created_at, id LIMIT 1`;

function findEventPlayer(event, assignments, players) {
  if (event.player_id) {
    return players.get(event.player_id) ?? null;
  }
  const assignment = event.dino_id && assignments.find((item) => item.dino_id === event.dino_id);
  if (!assignment) {
    return null;
  }
  return players.get(assignment.tamed_by_player_id) ?? players.get(assignment.player_id) ?? null;
}

function toEvent(event, assignments, players) {
  const player = findEventPlayer(event, assignments, players);
  return {
    id_event: event.id,
    event_type: event.event_type,
    id_player: player?.player_id ?? null,
    challenge_player_id: player?.id ?? null,
    player_name: player?.player_name ?? null,
    id_dino: event.dino_id,
    dino_name: event.dino_name,
    dino_image_url: event.dino_image_url,
    lives_after: event.lives_after,
    message: event.message,
    created_at: event.created_at,
  };
}

function secondsSince(moment) {
  return Math.max(0, (Date.now() - Date.parse(moment)) / 1000);
}

function countTames(tamed) {
  const counts = new Map();
  for (const assignment of tamed) {
    const player = assignment.player_id || assignment.tamed_by_player_id;
    counts.set(player, (counts.get(player) ?? 0) + 1);
  }
  return counts;
}

function isTamedLater(candidate, current) {
  const candidateMoment = candidate.tamed_at ?? "";
  const currentMoment = current.tamed_at ?? "";
  return candidateMoment === currentMoment ? candidate.id > current.id : candidateMoment > currentMoment;
}

function toZone(row) {
  return row.spawn_zone_id ? { id_spawn_zone: row.spawn_zone_id, name: row.zone_name } : null;
}

function toDino(assignment) {
  return {
    id_dino: assignment.dino_id,
    dino_name: assignment.dino_name,
    dino_image_url: assignment.dino_image_url,
  };
}

function findLastTamed(tamed) {
  return tamed.length ? toDino(tamed.reduce((last, item) => (isTamedLater(item, last) ? item : last))) : null;
}

export async function getOverlay({ db, params: [challengeId] }) {
  const [challengeRows, assignmentRows, playerRows, tameRows, eventRows, livesRows] = await db.batch([
    db.prepare(CHALLENGE).bind(challengeId),
    db.prepare(ASSIGNMENTS).bind(challengeId),
    selectParticipants(db, challengeId),
    db.prepare(`${EVENT_COLUMNS} AND e.event_type = 'dino_tamed' ${NEWEST_FIRST}`).bind(challengeId, RECENT_TAMES),
    db.prepare(`${EVENT_COLUMNS} ${NEWEST_FIRST}`).bind(challengeId, RECENT_EVENTS),
    db.prepare(STARTING_LIVES).bind(challengeId),
  ]);

  const [challenge] = challengeRows.results;
  if (!challenge) {
    throw new ApiError(404, "Desafio no encontrado");
  }

  const assignments = assignmentRows.results;
  const players = byId(playerRows.results);
  const tamed = assignments.filter((assignment) => assignment.is_tamed);
  const tameCounts = countTames(tamed);
  const readEvent = (event) => toEvent(event, assignments, players);

  return {
    id_challenge: challenge.id,
    challenge_name: challenge.name,
    map: { id_map: challenge.map_id, name: challenge.map_name, image_url: challenge.map_image_url },
    spawn_zone: toZone(challenge),
    current_lives: challenge.current_lives,
    initial_lives: livesRows.results[0]?.lives_after ?? assignments.length,
    completed_dinos_count: tamed.length,
    total_dinos_count: assignments.length,
    players: playerRows.results
      .filter((player) => player.is_active)
      .map((player) => ({
        id_player: player.player_id,
        challenge_player_id: player.id,
        player_name: player.player_name,
        player_icon_url: player.player_icon_url,
        tamed_count: tameCounts.get(player.id) ?? 0,
        spawn_zone: toZone(player),
      })),
    pending_dinos: assignments
      .filter((assignment) => !assignment.is_tamed)
      .map((assignment) => ({
        assignment_id: assignment.id,
        challenge_player_id: assignment.player_id,
        ...toDino(assignment),
      })),
    last_tamed_dino: findLastTamed(tamed),
    recent_tamed_dinos: tameRows.results.map(readEvent),
    recent_events: eventRows.results.map(readEvent).map((event) => ({
      ...event,
      seconds_ago: secondsSince(event.created_at),
    })),
  };
}
