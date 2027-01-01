import { useEffect, useMemo } from "react";
import { createLiveReload } from "../utils/liveReload.js";

export function useLiveReload(load) {
  const live = useMemo(() => createLiveReload(load), [load]);

  useEffect(() => live.cancel, [live]);

  return live;
}
