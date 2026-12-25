const SAMPLE_PLAYERS = ["Helena", "Rockwell", "Mei Yin", "Diana"];
const SAMPLE_PENDING = ["Rex", "Spinosaurus", "Quetzal", "Therizinosaurus", "Direwolf", "Baryonyx"];
const SAMPLE_EVENTS = [
  { event_type: "dino_tamed", dino_name: "Achatina" },
  { event_type: "life_decreased" },
  { event_type: "dino_tamed", dino_name: "Basilisk" },
  { event_type: "life_increased" },
  { event_type: "dino_tamed", dino_name: "Allosaurus" },
  { event_type: "dino_untamed", dino_name: "Araneo" },
];

export function sampleOverlay(players) {
  const people = players.length
    ? players.map(({ id, name, icon_url }) => ({ id_player: id, player_name: name, player_icon_url: icon_url }))
    : SAMPLE_PLAYERS.map((name, index) => ({ id_player: -index - 1, player_name: name, player_icon_url: null }));
  const participants = people.map((player, index) => ({
    ...player,
    challenge_player_id: -index - 1,
    tamed_count: Math.max(0, 3 - index),
  }));

  return {
    id_challenge: null,
    challenge_name: "Reto IRK",
    map: { id_map: null, name: "Fjordur", image_url: null },
    spawn_zone: { id_spawn_zone: null, name: "Vannaheim" },
    current_lives: 9,
    initial_lives: 15,
    completed_dinos_count: 6,
    total_dinos_count: 6 + SAMPLE_PENDING.length,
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
