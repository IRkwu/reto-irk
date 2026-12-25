import { useEffect, useRef, useState } from "react";
import { hopDelay, prefersCalm, walkLength, zonePath } from "./wheel.js";

const SETTLE_MS = 260;
const ZOOM_OUT_MS = 420;

export function useZoneWalk(pool, spin, onLanded) {
  const [hop, setHop] = useState(null);
  const onLandedRef = useRef(onLanded);

  useEffect(() => {
    onLandedRef.current = onLanded;
  }, [onLanded]);

  useEffect(() => {
    if (!spin) {
      return undefined;
    }

    const calm = prefersCalm();
    const target = pool.findIndex((zone) => zone.id === spin.item.id);
    const path = calm ? [] : zonePath(pool.length, target, walkLength(pool.length));
    let timer = window.setTimeout(
      function move(step) {
        if (step === path.length) {
          setHop(null);
          onLandedRef.current(spin.item);
          return;
        }
        setHop({ id: pool[path[step]].id, previousId: pool[path[step - 1]]?.id ?? null });
        timer = window.setTimeout(
          move,
          step === path.length - 1 ? SETTLE_MS : hopDelay(step, path.length),
          step + 1
        );
      },
      spin.again && !calm ? ZOOM_OUT_MS : 0,
      0
    );

    return () => window.clearTimeout(timer);
  }, [pool, spin]);

  return hop;
}
