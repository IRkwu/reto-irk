import { useEffect, useState } from "react";
import { turnAt } from "../utils/overlayFeed.js";

export function useOverlayTurn(every) {
  const [now, setNow] = useState(() => Date.now());
  const turn = turnAt(now, every);

  useEffect(() => {
    const nextTurn = (turn + 1) * every * 1000;
    const timer = window.setTimeout(() => setNow(Date.now()), Math.max(20, nextTurn - Date.now()));
    return () => window.clearTimeout(timer);
  }, [every, turn, now]);

  return turn;
}
