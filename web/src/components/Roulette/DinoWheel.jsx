import { useCallback, useEffect, useRef, useState } from "react";
import DinoName from "../Expedition/DinoName.jsx";
import Picture from "../Expedition/Picture.jsx";
import {
  centeredDino,
  MAX_TILES,
  mixHalf,
  placeWinner,
  prefersCalm,
  refreshOrder,
  shuffle,
  visibleTiles,
} from "./wheel.js";

const MIX_MS = 650;
const SPIN_MS = 2900;

function settle(progress) {
  return 1 - (1 - progress) ** 3;
}

export default function DinoWheel({ pool, mapImage, spin, onLanded }) {
  const size = Math.min(MAX_TILES, pool.length);
  const [view, setView] = useState(() => ({ order: shuffle(pool), position: 0 }));
  const viewRef = useRef(view);
  const onLandedRef = useRef(onLanded);

  useEffect(() => {
    onLandedRef.current = onLanded;
  }, [onLanded]);

  const show = useCallback((next) => {
    viewRef.current = next;
    setView(next);
  }, []);

  useEffect(() => {
    if (spin || size <= 1 || prefersCalm()) {
      return undefined;
    }

    let turn = 0;
    const timer = window.setInterval(() => {
      const { order, position } = viewRef.current;
      show({ order: mixHalf(order, size, turn), position });
      turn = 1 - turn;
    }, MIX_MS);

    return () => window.clearInterval(timer);
  }, [show, size, spin]);

  useEffect(() => {
    if (!spin) {
      return undefined;
    }

    const from = viewRef.current.position;
    const target = Math.ceil(from) + size * 2 + Math.floor(Math.random() * size);
    const order = placeWinner(
      refreshOrder(viewRef.current.order, spin.pool),
      target,
      spin.item.id
    );
    const duration = prefersCalm() || size === 1 ? 0 : SPIN_MS;
    let startedAt = null;
    let frame = window.requestAnimationFrame(function advance(now) {
      startedAt ??= now;
      const progress = duration ? Math.min(1, (now - startedAt) / duration) : 1;
      show({ order, position: from + (target - from) * settle(progress) });

      if (progress < 1) {
        frame = window.requestAnimationFrame(advance);
        return;
      }
      onLandedRef.current(spin.item);
    });

    return () => window.cancelAnimationFrame(frame);
  }, [show, size, spin]);

  const center = centeredDino(view.order, view.position);

  return (
    <div className="wheel" aria-hidden="true">
      <Picture src={mapImage} className="wheelMap" fallbackIcon="maps" />
      <div className="orbit">
        {visibleTiles(view.order, view.position, size).map((tile, index) => (
          <div
            key={index}
            className={tile.lit ? "lit" : undefined}
            style={{
              transform: `rotate(${tile.angle}deg) translateY(-254%) rotate(${-tile.angle}deg)`,
            }}
          >
            <Picture dino={tile.dino} />
          </div>
        ))}
      </div>
      <div className="wheelCenter">
        <Picture dino={center} />
        <DinoName name={center.name} />
      </div>
    </div>
  );
}
