import { useCallback } from "react";
import { useLiveSocket } from "./useLiveSocket";

export function useChallengeSocket(challengeId, onChange) {
  const handleMessage = useCallback(
    (message) => {
      if (message?.type !== "connected") {
        onChange(message);
      }
    },
    [onChange]
  );
  const handleReconnect = useCallback(() => onChange({ type: "reconnected" }), [onChange]);

  return useLiveSocket(challengeId ? `/ws/challenges/${challengeId}` : null, {
    onMessage: handleMessage,
    onReconnect: handleReconnect,
  });
}
