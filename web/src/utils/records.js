export const MAX_DINOS_PER_PLAYER = 20;
export const TAMING_STATES = ["tamed", "pending", "lost"];

export function progressOf(assignments) {
  const tamed = assignments.filter((assignment) => assignment.is_tamed).length;
  const total = assignments.length;
  return { tamed, total };
}

export function assignmentsOf(assignments, participantId) {
  return assignments.filter((assignment) => assignment.player_id === participantId);
}

export function latestTame(assignments) {
  return assignments
    .filter((assignment) => assignment.is_tamed && assignment.tamed_at)
    .reduce(
      (latest, assignment) =>
        !latest || new Date(assignment.tamed_at) > new Date(latest.tamed_at) ? assignment : latest,
      null
    );
}

export function isAvailableInGame(challengeGame, itemGame) {
  return challengeGame === "ark_survival_ascended" || itemGame === "ark_survival_evolved";
}

export function itemsInGame(items, game) {
  return items.filter((item) => isAvailableInGame(game, item.game));
}

export function statusOf({ status, started_at: startedAt, current_lives: lives }) {
  return status === "cancelled" && startedAt && lives === 0 ? "lost" : status;
}

export function isPlayed({ status, started_at: startedAt }) {
  return (
    status === "active" || status === "completed" || (status === "cancelled" && Boolean(startedAt))
  );
}

export function objectivesOf(record, playerId) {
  const participant = record.players.find((item) => item.player_id === playerId);
  return participant ? assignmentsOf(record.assignments, participant.id) : [];
}

function stateOf(assignment, challenge) {
  if (assignment.is_tamed) {
    return "tamed";
  }
  const status = statusOf(challenge);
  if (status === "active") {
    return "pending";
  }
  return status === "lost" ? "lost" : "void";
}

function findLostDinoIds(history) {
  const tames = history.flatMap(({ objectives }) => objectives.filter(({ state }) => state === "tamed"));
  const wasTamedAfter = (dinoId, moment) =>
    tames.some((tame) => tame.dino_id === dinoId && new Date(tame.tamed_at) > new Date(moment));

  return new Set(
    history.flatMap(({ record, objectives }) =>
      objectives
        .filter(
          ({ state, dino_id: dinoId }) =>
            state === "lost" && !wasTamedAfter(dinoId, record.challenge.completed_at)
        )
        .map(({ dino_id: dinoId }) => dinoId)
    )
  );
}

export function playerStats(records, playerId) {
  const history = records
    .map((record) => ({
      record,
      objectives: objectivesOf(record, playerId).map((assignment) => ({
        ...assignment,
        state: stateOf(assignment, record.challenge),
      })),
    }))
    .filter(({ objectives }) => objectives.length);
  const objectives = history.flatMap((entry) => entry.objectives);
  const lostDinoIds = findLostDinoIds(history);
  const countObjectives = (state) => objectives.filter((item) => item.state === state).length;
  const countRounds = (status) =>
    history.filter(({ record }) => statusOf(record.challenge) === status).length;
  const tamed = countObjectives("tamed");
  const pending = countObjectives("pending");
  const lost = lostDinoIds.size;
  const total = tamed + pending + lost;

  return {
    history,
    objectives,
    tamed,
    pending,
    lost,
    total,
    percent: total ? Math.round((tamed * 100) / total) : null,
    lostDinoIds,
    active: countRounds("active"),
    completed: countRounds("completed"),
    lostRounds: countRounds("lost"),
    cancelled: countRounds("cancelled"),
    species: new Set(
      objectives.filter((assignment) => assignment.is_tamed).map((assignment) => assignment.dino_id)
    ).size,
  };
}

export function roundsWith(history, state, lostDinoIds) {
  return history
    .map((entry) => ({
      ...entry,
      shown: entry.objectives.filter(
        (item) => item.state === state && (state !== "lost" || lostDinoIds.has(item.dino_id))
      ),
    }))
    .filter(({ shown }) => shown.length);
}

export function countShown(rounds, state) {
  const dinoIds = rounds.flatMap(({ shown }) => shown.map((item) => item.dino_id));
  return state === "lost" ? new Set(dinoIds).size : dinoIds.length;
}

export function leftUncounted(challenge, objectives) {
  return statusOf(challenge) === "cancelled" && objectives.some(({ state }) => state === "void");
}

export function startIssue(participants, assignments, availableDinoIds) {
  if (participants.some((participant) => !assignmentsOf(assignments, participant.id).length)) {
    return "playersWithoutDinos";
  }
  if (assignments.some((assignment) => !availableDinoIds.has(assignment.dino_id))) {
    return "unavailableDinos";
  }
  return null;
}
