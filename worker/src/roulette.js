import { requireOpen, ROULETTE_CLOSED } from "./assignments.js";
import { requireChallenge } from "./challenges.js";
import { withFlag } from "./database.js";
import { integer, oneOf, readBody, required, text } from "./fields.js";
import { ApiError } from "./http.js";
import { requireParticipant } from "./roster.js";
import { isDinoInGame } from "./rules.js";

const DINOS = `
  SELECT d.id, d.name, d.image_url, d.game FROM dino_maps dm
  JOIN dinos d ON d.id = dm.dino_id
  WHERE dm.map_id = ? AND dm.is_active = 1 AND d.is_active = 1
    AND NOT EXISTS (
      SELECT 1 FROM challenge_dino_assignments a WHERE a.challenge_id = ? AND a.dino_id = d.id
    )
  ORDER BY d.name COLLATE NOCASE, d.id`;

const ZONES = `
  SELECT z.*, EXISTS (
    SELECT 1 FROM challenge_players p WHERE p.challenge_id = ? AND p.id <> ? AND p.spawn_zone_id = z.id
  ) AS is_taken
  FROM spawn_zones z
  WHERE z.map_id = ? AND z.is_active = 1
  ORDER BY z.name COLLATE NOCASE, z.id`;

async function readDinos(db, challenge) {
  const { results } = await db.prepare(DINOS).bind(challenge.map_id, challenge.id).all();
  return { pool: results.filter((dino) => isDinoInGame(challenge.game, dino.game)) };
}

async function readZones(db, challenge, participantId) {
  const { results } = await db.prepare(ZONES).bind(challenge.id, participantId, challenge.map_id).all();
  const takenIds = new Set(results.filter((zone) => zone.is_taken).map((zone) => zone.id));
  const zones = results.map(({ is_taken: _, ...zone }) => withFlag(zone));
  return { zones, pool: zones.filter((zone) => !takenIds.has(zone.id)) };
}

const KINDS = {
  dino: { readLists: readDinos, emptyMessage: "No hay dinos disponibles para la ruleta" },
  zone: { readLists: readZones, emptyMessage: "No hay zonas disponibles para la ruleta" },
};

const ROULETTE_ID = { id: required(text(64, 1)) };
const ROULETTE = {
  ...ROULETTE_ID,
  kind: required(oneOf(Object.keys(KINDS))),
  player_id: required(integer()),
};

async function readRoulette({ db, request, params: [challengeId] }) {
  const roulette = await readBody(request, ROULETTE, { isStrict: true });
  const challenge = await requireChallenge(db, challengeId);
  requireOpen(challenge, ROULETTE_CLOSED);
  await requireParticipant(db, challengeId, roulette.player_id);
  const { readLists, emptyMessage } = KINDS[roulette.kind];
  const lists = await readLists(db, challenge, roulette.player_id);
  if (!lists.pool.length) {
    throw new ApiError(404, emptyMessage);
  }
  return { ...roulette, ...lists };
}

export async function openRoulette(context) {
  const roulette = await readRoulette(context);
  context.live.notifyChallenge(context.params[0], "roulette_opened", { roulette });
  return roulette;
}

export async function rollRoulette(context) {
  const opened = await readRoulette(context);
  const roulette = { ...opened, result: opened.pool[Math.floor(Math.random() * opened.pool.length)] };
  context.live.notifyChallenge(context.params[0], "roulette_spun", { roulette });
  return roulette;
}

export async function closeRoulette({ live, request, params: [challengeId] }) {
  const roulette = await readBody(request, ROULETTE_ID, { isStrict: true });
  live.notifyChallenge(challengeId, "roulette_closed", { roulette });
}
