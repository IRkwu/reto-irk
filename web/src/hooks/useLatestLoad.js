import { useCallback, useRef } from "react";
import { useStaleRequestGuard } from "./useStaleRequestGuard";

export function useLatestLoad(fetchData, onData, onError) {
  const latestLoadRef = useRef(null);
  const { nextRequestId, isCurrentRequest } = useStaleRequestGuard();

  return useCallback(() => {
    const requestId = nextRequestId();
    const request = (async () => {
      try {
        const data = await fetchData();

        if (isCurrentRequest(requestId)) {
          return onData(data);
        }
      } catch (err) {
        if (isCurrentRequest(requestId)) {
          onError(err);
          return null;
        }
      }
      return latestLoadRef.current === request ? null : latestLoadRef.current;
    })();

    latestLoadRef.current = request;
    return request;
  }, [fetchData, isCurrentRequest, nextRequestId, onData, onError]);
}
