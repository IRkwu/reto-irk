const KINDS = {
  dino_tamed: "tame",
  dino_untamed: "untame",
  life_increased: "up",
  life_decreased: "down",
  challenge_started: "start",
  challenge_completed: "done",
  challenge_cancelled: "cancel",
};

const LIFE_CHANGES = { up: 1, down: -1 };
const CANCEL_KINDS = ["cancel", "lost"];
const DEFAULT_CANCEL_MESSAGE = "Desafio cancelado";

export function eventKind(event) {
  if (event.event_type === "challenge_cancelled" && event.lives_after === 0) {
    return "lost";
  }
  return KINDS[event.event_type];
}

export function lifeChange(event) {
  return LIFE_CHANGES[eventKind(event)] || 0;
}

export function cancelReason(event) {
  const cancelled = event && CANCEL_KINDS.includes(eventKind(event));

  if (!cancelled || event.message === DEFAULT_CANCEL_MESSAGE) {
    return "";
  }
  return event.message || "";
}

export function filterEvents(events, who) {
  if (who === "all") {
    return events;
  }
  if (who === "lives") {
    return events.filter((event) => lifeChange(event));
  }
  return events.filter((event) => event.player_id === who);
}

export function recentEvents(events, count = 4) {
  return events.slice(0, count);
}

export function dayOf(value, now = new Date()) {
  const date = new Date(value);
  const yesterday = new Date(now);
  yesterday.setDate(yesterday.getDate() - 1);

  if (date.toDateString() === now.toDateString()) {
    return "today";
  }
  if (date.toDateString() === yesterday.toDateString()) {
    return "yesterday";
  }
  return "older";
}

export function minutesAgo(value, now = new Date()) {
  const minutes = Math.max(0, Math.floor((now - new Date(value)) / 60000));
  return minutes < 60 ? minutes : null;
}

export function groupByDay(events, now = new Date()) {
  const days = [];

  events.forEach((event) => {
    const key = new Date(event.created_at).toDateString();

    if (days.at(-1)?.key !== key) {
      days.push({ key, day: dayOf(event.created_at, now), date: event.created_at, events: [] });
    }
    days.at(-1).events.push(event);
  });

  return days;
}

export function livesNote(event) {
  const lives = event.lives_after ?? 0;

  switch (eventKind(event)) {
    case "done":
      return { key: "allTamed", lives };
    case "lost":
      return { key: "outOfLives", lives };
    case "down":
      if (!lives) return { key: "noLives", lives };
      return { key: lives === 1 ? "oneLifeLeft" : "livesLeft", lives };
    case "up":
      return { key: lives === 1 ? "nowOneLife" : "nowLives", lives };
    default:
      return { key: lives === 1 ? "withOneLife" : "withLives", lives };
  }
}
