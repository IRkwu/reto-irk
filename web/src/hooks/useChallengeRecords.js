import { useCallback, useEffect, useRef, useState } from "react";
import { loadChallengeRecords } from "../services/challengeRecords.js";
import { challengeService } from "../services/challengeService";
import { mapService } from "../services/mapService";
import { listAll, newestFirst } from "../utils/listing.js";
import { isPlayed } from "../utils/records.js";
import { useLatestLoad } from "./useLatestLoad.js";

const PENDING = { records: [], maps: [], busy: true, error: null };

export function useChallengeRecords() {
  const [state, setState] = useState(PENDING);
  const loadedRef = useRef(new Map());

  const fetchRecords = useCallback(async () => {
    const [challenges, maps] = await Promise.all([
      listAll(challengeService.list),
      listAll(mapService.list),
    ]);
    const played = newestFirst(challenges).filter(isPlayed);
    return { records: await loadChallengeRecords(played, loadedRef.current), maps };
  }, []);
  const showRecords = useCallback((data) => setState({ ...data, busy: false, error: null }), []);
  const showError = useCallback((error) => setState({ ...PENDING, busy: false, error }), []);
  const load = useLatestLoad(fetchRecords, showRecords, showError);

  const reload = useCallback(() => {
    setState(PENDING);
    return load();
  }, [load]);

  useEffect(() => {
    load();
  }, [load]);

  return { ...state, reload };
}
