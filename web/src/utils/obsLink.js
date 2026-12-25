const PLAYER_STORAGE_KEY = "reto-irk-obs-player";

export function buildOverlayPath({ challengeId, playerId, language, isPreview = false }) {
  const query = new URLSearchParams({ player: playerId, lang: language });
  if (isPreview) {
    query.set("preview", "1");
  }
  return `/obs/${challengeId}?${query}`;
}

export function readObsPlayer() {
  try {
    return Number(localStorage.getItem(PLAYER_STORAGE_KEY)) || null;
  } catch {
    return null;
  }
}

export function storeObsPlayer(playerId) {
  try {
    localStorage.setItem(PLAYER_STORAGE_KEY, String(playerId));
  } catch {
    return;
  }
}

export function pickObsPlayer({ players, participantIds, storedId, mustParticipate }) {
  const participants = players.filter((player) => participantIds.includes(player.id));
  const candidates = mustParticipate && participants.length ? participants : players;
  const chosen = candidates.find((player) => player.id === storedId) || participants[0] || players[0];
  return chosen?.id ?? null;
}
