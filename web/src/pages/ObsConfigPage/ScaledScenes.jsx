import { useLayoutEffect, useRef, useState } from "react";
import OverlayAlert from "../../components/OverlayScene/OverlayAlert.jsx";
import OverlayScene from "../../components/OverlayScene/OverlayScene.jsx";
import { fitStage } from "../../utils/overlayGeometry.js";
import { sceneClassName, sceneColors } from "../../utils/overlayLook.js";
import { stillAlerts } from "../../utils/overlaySamples.js";

function useBoxSize(boxRef) {
  const [size, setSize] = useState({ width: 0, height: 0 });

  useLayoutEffect(() => {
    const box = boxRef.current;
    const update = () => setSize({ width: box.clientWidth, height: box.clientHeight });
    const observer = new ResizeObserver(update);
    update();
    observer.observe(box);
    return () => observer.disconnect();
  }, [boxRef]);

  return size;
}

export function LayoutThumb({ layout, overlay, playerId }) {
  const boxRef = useRef(null);
  const size = useBoxSize(boxRef);
  const { scale, width } = fitStage(size.width, size.height, layout.format);

  return (
    <span className="obsThumb" ref={boxRef} aria-hidden="true">
      <OverlayScene
        layout={layout}
        overlay={overlay}
        playerId={playerId}
        alerts={stillAlerts(overlay, layout.blocks.alerts)}
        style={{ transform: `translate(${Math.max(0, (size.width - width) / 2)}px, 0) scale(${scale})` }}
      />
    </span>
  );
}

export function StyleSample({ style, theme, alert, overlay }) {
  const boxRef = useRef(null);
  const sceneRef = useRef(null);
  const size = useBoxSize(boxRef);

  useLayoutEffect(() => {
    const { offsetWidth, offsetHeight } = sceneRef.current.firstElementChild;
    const scale = Math.min((size.width - 10) / offsetWidth, (size.height - 6) / offsetHeight);
    const left = (size.width - offsetWidth * scale) / 2;
    const top = (size.height - offsetHeight * scale) / 2;
    sceneRef.current.style.transform = `translate(${left}px, ${top}px) scale(${scale})`;
  });

  return (
    <span className="obsSample" ref={boxRef} aria-hidden="true">
      <span ref={sceneRef} className={sceneClassName(style)} style={sceneColors(theme, null)}>
        <section className="ov-block ov-alerts ov-stripe-left" style={{ "--ov-size": 1 }}>
          <OverlayAlert alert={alert} style={style} showsLives overlay={overlay} />
        </section>
      </span>
    </span>
  );
}
