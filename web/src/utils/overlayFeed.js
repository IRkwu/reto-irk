export const FRESH_SECONDS = 20;
const LIFE_LOSS_EVENTS = ["life_decreased", "dino_untamed"];

export function participantOf(overlay, playerId) {
  return overlay.players.find((player) => player.id_player === playerId) || null;
}

export function pendingOf(overlay, own, playerId) {
  const participant = participantOf(overlay, playerId);

  if (own.owner === "own" && participant) {
    return overlay.pending_dinos.filter(
      (dino) => dino.challenge_player_id === participant.challenge_player_id
    );
  }

  const groups = new Map();
  overlay.pending_dinos.forEach((dino) => {
    groups.set(dino.challenge_player_id, [...(groups.get(dino.challenge_player_id) || []), dino]);
  });
  const queues = [...groups.values()];
  const longest = Math.max(0, ...queues.map((queue) => queue.length));
  return Array.from({ length: longest }, (_, index) => queues.map((queue) => queue[index]))
    .flat()
    .filter(Boolean);
}

export function turnAt(now, every) {
  return Math.floor(now / (every * 1000));
}

export function pageOf(dinos, amount, turn) {
  if (dinos.length <= amount) {
    return dinos;
  }
  return Array.from({ length: amount }, (_, index) => dinos[(turn * amount + index) % dinos.length]);
}

export function readNewEvents(events, lastId) {
  const newestId = events.reduce((highest, event) => Math.max(highest, event.id_event), lastId ?? 0);
  const fresh =
    lastId === null
      ? []
      : events
          .filter((event) => event.id_event > lastId && event.seconds_ago <= FRESH_SECONDS)
          .sort((a, b) => a.id_event - b.id_event);
  return { lastId: newestId, fresh };
}

export function tamedDinoOf(events) {
  return events.filter((event) => event.event_type === "dino_tamed").at(-1)?.dino_name ?? null;
}

export function soundKindOf(events) {
  if (events.some((event) => event.event_type === "challenge_completed")) {
    return "challenge_completed";
  }
  if (events.some((event) => LIFE_LOSS_EVENTS.includes(event.event_type) && event.lives_after === 0)) {
    return "challenge_lost";
  }
  return events.at(-1)?.event_type ?? null;
}

export function soundFor(kind, own) {
  if (!kind || !own.visible || !own.sound || own.kinds[kind] === false) {
    return "none";
  }
  return own.sounds[kind] || "none";
}
