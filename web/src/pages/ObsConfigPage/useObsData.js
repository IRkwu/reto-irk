import { useCallback, useEffect, useState } from "react";
import { useLatestLoad } from "../../hooks/useLatestLoad";
import { challengeService } from "../../services/challengeService";
import { overlayService } from "../../services/overlayService";
import { playerService } from "../../services/playerService";
import { listAll } from "../../utils/listing.js";
import { sampleOverlay } from "../../utils/overlaySamples.js";

export function useObsData(requestedChallengeId) {
  const [data, setData] = useState(null);
  const [hasFailed, setHasFailed] = useState(false);

  const fetchData = useCallback(async () => {
    const [players, challenges] = await Promise.all([
      listAll(playerService.list, { is_active: true }),
      listAll(challengeService.list, { status: "active" }),
    ]);
    const challenge = challenges.find(({ id }) => id === requestedChallengeId) || challenges[0];
    const overlay = challenge ? await overlayService.getOverlay(challenge.id) : sampleOverlay(players);
    return { players, challengeId: challenge?.id ?? null, overlay };
  }, [requestedChallengeId]);

  const handleData = useCallback((next) => {
    setData(next);
    setHasFailed(false);
  }, []);
  const handleError = useCallback(() => setHasFailed(true), []);
  const load = useLatestLoad(fetchData, handleData, handleError);

  useEffect(() => {
    load();
  }, [load]);

  return { data, hasFailed, load };
}
