import { normalizeText } from "./listing.js";

export const ZONE_LEVELS = ["Recommended", "Easiest", "Easy", "Medium", "Hard", "Very Hard"];

export function hasZoneNamed(zones, name, ignoredZoneId = null) {
  return zones.some(
    (zone) =>
      zone.id !== ignoredZoneId &&
      normalizeText(zone.name) === normalizeText(name)
  );
}

export function freeZones(zones, participants, participantId = null) {
  const taken = new Set(
    participants
      .filter((participant) => participant.id !== participantId)
      .map((participant) => participant.spawn_zone_id)
      .filter(Boolean)
  );
  return zones.filter((zone) => !taken.has(zone.id));
}

export function ownersOf(participants, exceptId) {
  return new Map(
    participants
      .filter((participant) => participant.id !== exceptId && participant.spawn_zone_id)
      .map((participant) => [participant.spawn_zone_id, participant.player])
  );
}
