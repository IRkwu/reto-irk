const SAMPLE_PLAYERS = ["Helena", "Rockwell", "Mei Yin", "Diana"];
const SAMPLE_TAMES = [3, 2, 2, 1];
const SAMPLE_PENDING = [
  "Rex",
  "Spinosaurus",
  "Quetzal",
  "Direwolf",
  "Baryonyx",
  "Argentavis",
  "Raptor",
  "Ankylosaurus",
  "Therizinosaurus",
  "Carcharodontosaurus",
  "Giganotosaurus",
  "Megatherium",
];
const SAMPLE_EVENTS = [
  { event_type: "dino_tamed", dino_name: "Achatina" },
  { event_type: "life_decreased" },
  { event_type: "dino_tamed", dino_name: "Basilisk" },
  { event_type: "life_increased" },
  { event_type: "dino_tamed", dino_name: "Allosaurus" },
  { event_type: "dino_untamed", dino_name: "Araneo" },
];

function samplePeople(players, playerId) {
  const oldest = [...players].sort((a, b) => a.id - b.id);
  const people = SAMPLE_PLAYERS.map((name, index) => oldest[index] ?? { id: -index - 1, name, icon_url: null });
  const chosen = players.find((player) => player.id === playerId);
  return !chosen || people.includes(chosen) ? people : [...people.slice(0, -1), chosen];
}

export function sampleOverlay({ players, playerId, challenge, zoneName }) {
  const zoneOf = (id) => challenge?.players.find((player) => player.id_player === id)?.spawn_zone ?? null;
  const participants = samplePeople(players, playerId).map((player, index) => ({
    id_player: player.id,
    player_name: player.name,
    player_icon_url: player.icon_url,
    challenge_player_id: -index - 1,
    tamed_count: SAMPLE_TAMES[index],
    spawn_zone: zoneOf(player.id),
  }));
  const tamedCount = SAMPLE_TAMES.reduce((total, count) => total + count, 0);

  return {
    id_challenge: challenge?.id_challenge ?? null,
    challenge_name: challenge?.challenge_name ?? "Reto IRK",
    map: challenge?.map ?? { id_map: null, name: "Fjordur", image_url: null },
    spawn_zone: challenge?.spawn_zone ?? { id_spawn_zone: null, name: zoneName },
    current_lives: 9,
    initial_lives: 15,
    completed_dinos_count: tamedCount,
    total_dinos_count: tamedCount + SAMPLE_PENDING.length,
    players: participants,
    pending_dinos: SAMPLE_PENDING.map((name, index) => ({
      assignment_id: -index - 1,
      challenge_player_id: participants[index % participants.length].challenge_player_id,
      dino_name: name,
      dino_image_url: null,
    })),
    last_tamed_dino: { id_dino: null, dino_name: "Achatina", dino_image_url: null },
    recent_events: [],
  };
}

export function sampleEvents(overlay) {
  return SAMPLE_EVENTS.map((event, index) => ({
    ...event,
    id_event: -index - 1,
    player_name: event.dino_name ? overlay.players[index % (overlay.players.length || 1)]?.player_name : null,
    id_player: event.dino_name ? overlay.players[index % (overlay.players.length || 1)]?.id_player : null,
    lives_after: overlay.current_lives,
  }));
}

export function stillAlerts(overlay, own) {
  return sampleEvents(overlay)
    .filter((event) => own.kinds[event.event_type])
    .slice(0, Math.min(2, own.max))
    .map((event) => ({ key: event.id_event, event, leaving: false, still: true }));
}
