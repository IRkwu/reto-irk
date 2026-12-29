import { insertEvent, requireChallenge, saveChallenge, updateChallengeRow } from "./challenges.js";
import { deleteRow, now, updateRow } from "./database.js";
import { ApiError } from "./http.js";

const ENDINGS = {
  completed: { type: "challenge_completed", message: "Desafio completado" },
  cancelled: { type: "challenge_cancelled", message: "Desafio cancelado" },
};

const LAST_TAMED = `
  SELECT * FROM challenge_dino_assignments
  WHERE challenge_id = ? AND is_tamed = 1
  ORDER BY tamed_at DESC, id DESC LIMIT 1`;

const LAST_LOSS = `
  SELECT * FROM challenge_events
  WHERE challenge_id = ? AND event_type IN ('life_decreased', 'dino_untamed')
  ORDER BY created_at DESC, id DESC LIMIT 1`;

const LAST_TAME_EVENT = `
  SELECT * FROM challenge_events
  WHERE challenge_id = ? AND dino_id = ? AND event_type = 'dino_tamed'
  ORDER BY created_at DESC, id DESC LIMIT 1`;

function endingOf(total, tamed, lives) {
  if (total && tamed === total) {
    return "completed";
  }
  return lives ? null : "cancelled";
}

export function changeProgress(db, challenge, { lives, tamed = challenge.completed_dinos_count }) {
  const { id, total_dinos_count: total } = challenge;
  const status = endingOf(total, tamed, lives);
  if (!status) {
    return [updateChallengeRow(db, id, { current_lives: lives })];
  }
  return [
    updateChallengeRow(db, id, { current_lives: lives, status, completed_at: now() }),
    insertEvent(db, id, { ...ENDINGS[status], lives }),
  ];
}

function findTameEvent(db, challengeId, dinoId) {
  return db.prepare(LAST_TAME_EVENT).bind(challengeId, dinoId).first();
}

async function undoLastTame(db, { id, current_lives: lives }) {
  const assignment = await db.prepare(LAST_TAMED).bind(id).first();
  const tame = await findTameEvent(db, id, assignment.dino_id);
  return {
    lives: Math.max(lives - 1, 1),
    statements: [
      updateRow(db, "challenge_dino_assignments", assignment.id, {
        is_tamed: false,
        tamed_by_player_id: null,
        tamed_at: null,
      }),
      ...(tame ? [deleteRow(db, "challenge_events", tame.id)] : []),
    ],
  };
}

async function undoLastLoss(db, { id }) {
  const loss = await db.prepare(LAST_LOSS).bind(id).first();
  if (!loss) {
    return { lives: 1, statements: [] };
  }
  const statements = [deleteRow(db, "challenge_events", loss.id)];
  if (loss.event_type === "dino_untamed") {
    const tame = await findTameEvent(db, id, loss.dino_id);
    statements.push(
      db
        .prepare(
          `UPDATE challenge_dino_assignments SET is_tamed = 1, tamed_by_player_id = ?, tamed_at = ?
          WHERE challenge_id = ? AND dino_id = ?`
        )
        .bind(loss.player_id, tame?.created_at ?? loss.created_at, id, loss.dino_id)
    );
  }
  return { lives: 1, statements };
}

function undoLastMove(db, challenge) {
  if (challenge.status === "completed") {
    return undoLastTame(db, challenge);
  }
  return challenge.current_lives
    ? { lives: challenge.current_lives, statements: [] }
    : undoLastLoss(db, challenge);
}

export async function reopenChallenge({ db, live, params: [id] }) {
  const challenge = await requireChallenge(db, id);
  if (challenge.status === "active") {
    return challenge;
  }
  if (!challenge.started_at) {
    throw new ApiError(400, "Solo se puede reabrir un desafio que llego a empezar");
  }

  const { lives, statements } = await undoLastMove(db, challenge);
  const reopened = await saveChallenge(db, id, [
    ...statements,
    db
      .prepare(
        `DELETE FROM challenge_events
        WHERE challenge_id = ? AND event_type IN ('challenge_completed', 'challenge_cancelled')`
      )
      .bind(id),
    updateChallengeRow(db, id, { status: "active", completed_at: null, current_lives: lives }),
  ]);
  live.notifyChallenge(id, "challenge_reopened");
  return reopened;
}
