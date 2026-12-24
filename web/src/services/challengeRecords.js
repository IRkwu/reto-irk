import { loadMissing } from "../utils/listing.js";
import { assignmentService } from "./assignmentService";
import { challengePlayerService } from "./challengeService";

async function loadParticipation({ id }) {
  const [players, assignments] = await Promise.all([
    challengePlayerService.list(id),
    assignmentService.list(id),
  ]);
  return { players: players.sort((a, b) => a.position - b.position), assignments };
}

export async function loadChallengeRecords(challenges, loaded) {
  const participations = await loadMissing(challenges, 4, loaded, loadParticipation);
  return challenges.map((challenge, index) => ({ challenge, ...participations[index] }));
}
