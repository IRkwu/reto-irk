import { useCallback } from "react";
import { useLiveSocket } from "./useLiveSocket";

export function useChallengeSocket(challengeId, onChange, onRoulette) {
  const handleMessage = useCallback(
    (message) => {
      if (message?.type?.startsWith("roulette_")) {
        onRoulette?.(message);
      } else if (message?.type !== "connected") {
        onChange(message);
      }
    },
    [onChange, onRoulette]
  );
  const handleReconnect = useCallback(() => onChange({ type: "reconnected" }), [onChange]);

  return useLiveSocket(challengeId ? `/ws/challenges/${challengeId}` : null, {
    onMessage: handleMessage,
    onReconnect: handleReconnect,
  });
}
