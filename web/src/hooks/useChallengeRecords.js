import { useCallback, useEffect, useState } from "react";
import { challengeService } from "../services/challengeService";
import { mapService } from "../services/mapService";
import { listAll } from "../utils/listing.js";
import { useLatestLoad } from "./useLatestLoad.js";

const PENDING = { records: [], maps: [], busy: true, error: null };
const HISTORY_PAGE_SIZE = 50;

async function fetchRecords() {
  const [records, maps] = await Promise.all([
    listAll(challengeService.history, {}, HISTORY_PAGE_SIZE),
    listAll(mapService.list),
  ]);
  return { records, maps };
}

export function useChallengeRecords() {
  const [state, setState] = useState(PENDING);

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
