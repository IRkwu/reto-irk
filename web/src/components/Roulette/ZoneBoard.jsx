import { useEffect, useRef, useState } from "react";
import ZoneText from "../Expedition/ZoneText.jsx";
import { prefersCalm, zonePath } from "./wheel.js";

const JUMPS = 20;

export default function ZoneBoard({ pool, spin, onLanded }) {
  const [litIndex, setLitIndex] = useState(null);
  const boardRef = useRef(null);
  const onLandedRef = useRef(onLanded);

  useEffect(() => {
    onLandedRef.current = onLanded;
  }, [onLanded]);

  useEffect(() => {
    if (!spin) {
      return undefined;
    }

    const target = pool.findIndex((zone) => zone.id === spin.zone.id);
    const path = zonePath(pool.length, target, prefersCalm() || pool.length === 1 ? 1 : JUMPS);
    let timer = window.setTimeout(function jump(step = 0) {
      setLitIndex(path[step]);

      if (step < path.length - 1) {
        timer = window.setTimeout(jump, 70 + (step / path.length) ** 4 * 300, step + 1);
        return;
      }
      boardRef.current?.children[target]?.scrollIntoView({ block: "nearest" });
      onLandedRef.current(spin.zone);
    }, 0);

    return () => window.clearTimeout(timer);
  }, [pool, spin]);

  return (
    <div ref={boardRef} className={`zoneBoard ${pool.length > 12 ? "many" : ""}`} aria-hidden="true">
      {pool.map((zone, index) => (
        <div key={zone.id} className={`zone ${index === litIndex ? "lit" : ""}`}>
          <ZoneText name={zone.name} />
        </div>
      ))}
    </div>
  );
}
