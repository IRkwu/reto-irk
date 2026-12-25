import { oneOf, readBody, required, smallObject, text } from "./fields.js";
import { requirePlayer } from "./players.js";

const MAX_LAYOUT_BYTES = 16384;
const ALERTS = [
  "dino_tamed",
  "dino_untamed",
  "life_increased",
  "life_decreased",
  "challenge_completed",
  "challenge_lost",
];

const LAYOUT = { layout: required(smallObject(MAX_LAYOUT_BYTES)), source: required(text(64, 1)) };
const ALERT_TEST = { kind: required(oneOf(ALERTS)) };

function toLayout(row) {
  return { player_id: row.player_id, revision: row.revision, layout: JSON.parse(row.layout) };
}

export async function listLayouts({ db }) {
  const { results } = await db.prepare("SELECT * FROM player_overlay_layouts ORDER BY player_id").all();
  return results.map(toLayout);
}

export async function saveLayout({ db, live, request, params: [playerId] }) {
  const { layout, source } = await readBody(request, LAYOUT);
  await requirePlayer(db, playerId);
  const saved = toLayout(
    await db
      .prepare(
        `INSERT INTO player_overlay_layouts (player_id, revision, layout) VALUES (?, 1, ?)
        ON CONFLICT (player_id) DO UPDATE SET revision = revision + 1, layout = excluded.layout RETURNING *`
      )
      .bind(playerId, JSON.stringify(layout))
      .first()
  );
  live.sendLayout(saved, source);
  return saved;
}

export async function testAlert({ live, request, params: [playerId] }) {
  const { kind } = await readBody(request, ALERT_TEST);
  return { delivered: live.sendTest(playerId, kind) };
}

export async function getPublicLayout({ db, params: [playerId] }) {
  const saved = await db.prepare("SELECT * FROM player_overlay_layouts WHERE player_id = ?").bind(playerId).first();
  if (saved) {
    return toLayout(saved);
  }
  await requirePlayer(db, playerId);
  return { player_id: playerId, revision: 0, layout: null };
}
