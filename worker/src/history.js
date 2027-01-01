import { readQuery } from "./fields.js";

const PLAYED_PAGE = `
  FROM challenges c
  WHERE c.status IN ('active', 'completed') OR (c.status = 'cancelled' AND c.started_at IS NOT NULL)
  ORDER BY c.id DESC LIMIT ? OFFSET ?`;

const CHALLENGES = `
  SELECT c.id, c.name, c.map_id, c.game, c.status, c.current_lives, c.started_at, c.completed_at
  ${PLAYED_PAGE}`;

const PLAYERS = `
  SELECT cp.id, cp.challenge_id, cp.player_id
  FROM challenge_players cp
  WHERE cp.challenge_id IN (SELECT c.id ${PLAYED_PAGE})
  ORDER BY cp.position`;

const ASSIGNMENTS = `
  SELECT a.id, a.challenge_id, a.player_id, a.dino_id, a.is_tamed, a.tamed_at,
    d.name AS dino_name, d.image_url AS dino_image_url
  FROM challenge_dino_assignments a
  JOIN dinos d ON d.id = a.dino_id
  WHERE a.challenge_id IN (SELECT c.id ${PLAYED_PAGE})
  ORDER BY a.id`;

const byChallenge = (rows) => Map.groupBy(rows, (row) => row.challenge_id);

function toPlayer({ id, player_id }) {
  return { id, player_id };
}

function toAssignment(row) {
  return {
    id: row.id,
    player_id: row.player_id,
    dino_id: row.dino_id,
    is_tamed: Boolean(row.is_tamed),
    tamed_at: row.tamed_at,
    dino: { id: row.dino_id, name: row.dino_name, image_url: row.dino_image_url },
  };
}

export async function listHistory({ db, query }) {
  const { page } = readQuery(query);
  const [challenges, players, assignments] = (
    await db.batch(
      [CHALLENGES, PLAYERS, ASSIGNMENTS].map((sql) => db.prepare(sql).bind(page.limit, page.skip))
    )
  ).map(({ results }) => results);
  const playersByChallenge = byChallenge(players);
  const assignmentsByChallenge = byChallenge(assignments);

  return challenges.map((challenge) => ({
    challenge,
    players: (playersByChallenge.get(challenge.id) ?? []).map(toPlayer),
    assignments: (assignmentsByChallenge.get(challenge.id) ?? []).map(toAssignment),
  }));
}
