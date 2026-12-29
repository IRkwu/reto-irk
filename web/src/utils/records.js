export const MAX_DINOS_PER_PLAYER = 20;

export function progressOf(assignments) {
  const tamed = assignments.filter((assignment) => assignment.is_tamed).length;
  const total = assignments.length;
  return { tamed, total, percent: total ? Math.round((tamed * 100) / total) : null };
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

export function isPlayed({ status, started_at: startedAt }) {
  return (
    status === "active" || status === "completed" || (status === "cancelled" && Boolean(startedAt))
  );
}

export function objectivesOf(record, playerId) {
  const participant = record.players.find((item) => item.player_id === playerId);
  return participant ? assignmentsOf(record.assignments, participant.id) : [];
}

export function playerStats(records, playerId) {
  const history = records
    .map((record) => ({ record, objectives: objectivesOf(record, playerId) }))
    .filter(({ objectives }) => objectives.length);
  const objectives = history.flatMap((entry) => entry.objectives);
  const active = history.filter(({ record }) => record.challenge.status === "active");

  return {
    ...progressOf(objectives),
    history,
    objectives,
    active: active.length,
    completed: history.filter(({ record }) => record.challenge.status === "completed").length,
    pending: active
      .flatMap((entry) => entry.objectives)
      .filter((assignment) => !assignment.is_tamed).length,
    species: new Set(
      objectives.filter((assignment) => assignment.is_tamed).map((assignment) => assignment.dino_id)
    ).size,
  };
}

export function pendingRounds(history) {
  return history.filter(
    ({ record, objectives }) =>
      record.challenge.status === "active" && objectives.some((assignment) => !assignment.is_tamed)
  );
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
