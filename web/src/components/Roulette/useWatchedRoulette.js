import { useCallback, useReducer } from "react";
import { useChallengeSocket } from "../../hooks/useChallengeSocket";
import { isOwnRoulette, NOT_WATCHING, watchRoulette } from "./watchRoulette.js";

export function useWatchedRoulette(challengeId, onChange) {
  const [{ shown }, dispatch] = useReducer(watchRoulette, NOT_WATCHING);

  const handleChange = useCallback(
    (message) => {
      if (message?.type === "reconnected") {
        dispatch(message);
      }
      onChange(message);
    },
    [onChange]
  );
  const handleRoulette = useCallback(({ type, roulette }) => {
    if (!isOwnRoulette(roulette.id)) {
      const isBusy = Boolean(document.querySelector("dialog[open]"));
      dispatch({ type, roulette, isBusy });
    }
  }, []);
  const dismiss = useCallback(() => dispatch({ type: "dismissed" }), []);

  useChallengeSocket(challengeId, handleChange, handleRoulette);

  return { watched: shown, dismiss };
}
