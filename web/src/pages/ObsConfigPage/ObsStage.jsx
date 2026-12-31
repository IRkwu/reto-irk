import { useEffect, useLayoutEffect, useRef, useState } from "react";
import OverlayScene from "../../components/OverlayScene/OverlayScene.jsx";
import { useI18n } from "../../i18n";
import { fitStage, moveBox, nudgeBox, placeAt, resizeFrom } from "../../utils/overlayGeometry.js";

const NARROW_WIDTH = 820;
const DRAG_FROM = 4;
const FLOAT_GAP = 18;
const FLOAT_EDGE = 8;
const NO_GUIDES = { x: null, y: null };
const ARROWS = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };

function boxOf(node, scene, scale) {
  const outer = scene.getBoundingClientRect();
  const inner = node.getBoundingClientRect();
  return {
    x: (inner.left - outer.left) / scale,
    y: (inner.top - outer.top) / scale,
    w: inner.width / scale,
    h: inner.height / scale,
  };
}

function useCanvasSize(canvasRef) {
  const [size, setSize] = useState({ width: 0, height: 0 });

  useLayoutEffect(() => {
    const canvas = canvasRef.current;
    const update = () =>
      setSize({
        width: canvas.clientWidth,
        height: window.innerWidth <= NARROW_WIDTH ? window.innerHeight * 0.6 : canvas.clientHeight,
      });
    const observer = new ResizeObserver(update);
    update();
    observer.observe(canvas);
    window.addEventListener("resize", update);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", update);
    };
  }, [canvasRef]);

  return size;
}

function touches(one, other) {
  return (
    one.left < other.right && other.left < one.right && one.top < other.bottom && other.top < one.bottom
  );
}

function placeFloat(float, block, canvas, own) {
  const isRight = own.h === "right";
  const isTop = own.v === "top";
  const place = [block.dataset.block, own.h, own.v, own.x, own.y];
  if (window.innerWidth <= NARROW_WIDTH) {
    float.style.left = "";
    float.style.top = "";
    return;
  }
  const area = canvas.getBoundingClientRect();
  const target = block.getBoundingClientRect();
  const current = float.getBoundingClientRect();
  const { width, height } = current;
  const spot = [place, area.width, area.height].join();
  if (float.dataset.spot === spot && current.bottom <= area.bottom && !touches(current, target)) {
    return;
  }
  float.dataset.spot = spot;
  const after = target.right - area.left + FLOAT_GAP;
  const before = target.left - area.left - width - FLOAT_GAP;
  const fitsBefore = before >= 0;
  const fitsAfter = after + width <= area.width;
  const aligned = Math.min(Math.max(FLOAT_EDGE, target.left - area.left), area.width - width - FLOAT_EDGE);
  const beside = fitsBefore && (isRight || !fitsAfter) ? before : after;
  const left = fitsBefore || fitsAfter ? beside : aligned;
  const gap = fitsBefore || fitsAfter ? -target.height : FLOAT_GAP;
  const wanted = isTop ? target.bottom - area.top + gap : target.top - area.top - height - gap;
  const top = Math.min(Math.max(FLOAT_EDGE, wanted), area.height - height - FLOAT_EDGE);
  float.style.left = `${left}px`;
  float.style.top = `${Math.max(0, top)}px`;
}

export default function ObsStage({
  backdropClass,
  backdropStyle,
  layout,
  scene,
  sceneRef,
  selectedId,
  readLayout,
  onSelect,
  onDrag,
  onDragEnd,
  onPlace,
  children,
}) {
  const { t } = useI18n();
  const canvasRef = useRef(null);
  const floatRef = useRef(null);
  const dragRef = useRef(null);
  const placeRef = useRef(null);
  const [isMoving, setIsMoving] = useState(false);
  const [guides, setGuides] = useState(NO_GUIDES);
  const size = useCanvasSize(canvasRef);
  const stage = fitStage(size.width, size.height, layout.format);
  const selected = selectedId ? layout.blocks[selectedId] : null;
  const showsFloat = Boolean(selected?.visible);

  useLayoutEffect(() => {
    placeRef.current = () => {
      const block = selectedId && sceneRef.current?.querySelector(`[data-block="${selectedId}"]`);
      const isSliding = floatRef.current?.querySelector("input:active");
      if (block && floatRef.current && !isSliding) {
        placeFloat(floatRef.current, block, canvasRef.current, selected);
      }
    };
    placeRef.current();
  });

  useLayoutEffect(() => {
    if (!showsFloat) {
      return undefined;
    }
    const observer = new ResizeObserver(() => placeRef.current());
    observer.observe(floatRef.current);
    return () => observer.disconnect();
  }, [showsFloat]);

  useEffect(() => {
    if (floatRef.current) {
      floatRef.current.scrollTop = 0;
    }
  }, [selectedId]);

  function startDrag(event, id) {
    if (event.button) {
      return;
    }
    event.preventDefault();
    event.currentTarget.focus({ preventScroll: true });
    event.currentTarget.setPointerCapture(event.pointerId);
    onSelect(id);
    const before = readLayout();
    dragRef.current = {
      id,
      before,
      resizes: Boolean(event.target.closest("[data-resize]")),
      startX: event.clientX,
      startY: event.clientY,
      box: boxOf(event.currentTarget, sceneRef.current, stage.scale),
      moved: false,
    };
  }

  function drag(event) {
    const current = dragRef.current;
    if (!current) {
      return;
    }
    const dx = (event.clientX - current.startX) / stage.scale;
    const dy = (event.clientY - current.startY) / stage.scale;
    if (!current.moved && Math.hypot(dx, dy) * stage.scale < DRAG_FROM) {
      return;
    }
    if (!current.moved) {
      current.moved = true;
      setIsMoving(true);
    }
    const own = readLayout().blocks[current.id];
    if (current.resizes) {
      const { size: startSize } = current.before.blocks[current.id];
      onDrag(current.id, { ...own, size: resizeFrom(own, startSize, current.box, dx, dy) });
      return;
    }
    const moved = moveBox(current.box, dx, dy, layout.format);
    setGuides(moved.guides);
    onDrag(current.id, placeAt(own, layout.format, moved.box));
  }

  function endDrag() {
    const current = dragRef.current;
    dragRef.current = null;
    setIsMoving(false);
    setGuides(NO_GUIDES);
    if (current?.moved) {
      onDragEnd(current.before);
    }
  }

  function moveWithKeys(event, id) {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      onSelect(id);
      return;
    }
    const arrow = ARROWS[event.key];
    if (!arrow) {
      return;
    }
    event.preventDefault();
    const step = event.shiftKey ? 20 : 4;
    const box = boxOf(event.currentTarget, sceneRef.current, stage.scale);
    const next = nudgeBox(box, arrow[0] * step, arrow[1] * step, layout.format);
    onPlace(id, placeAt(readLayout().blocks[id], layout.format, next));
  }

  function blockProps(id) {
    return {
      className: id === selectedId ? "isSelected" : undefined,
      role: "button",
      tabIndex: 0,
      "aria-label": t("obsConfig.moveBlock", { name: t(`obsConfig.blocks.${id}`) }),
      onPointerDown: (event) => startDrag(event, id),
      onPointerMove: drag,
      onPointerUp: endDrag,
      onPointerCancel: endDrag,
      onKeyDown: (event) => moveWithKeys(event, id),
    };
  }

  function clearSelection(event) {
    if (selectedId && !event.target.closest(".obsFloat, [data-block]")) {
      onSelect(null);
    }
  }

  return (
    <div className={isMoving ? "obsCanvas isMoving" : "obsCanvas"} ref={canvasRef} onPointerDown={clearSelection}>
      <div
        className={`obsScreen ${backdropClass}`}
        style={{ ...backdropStyle, width: stage.width, height: stage.height }}
      >
        <OverlayScene
          {...scene}
          layout={layout}
          sceneRef={sceneRef}
          blockProps={blockProps}
          handle={<i className="obsHandle" data-resize title={t("obsConfig.resize")} />}
          style={{ transform: `scale(${stage.scale})`, "--stage-scale": stage.scale }}
        />
        <div className="obsGuides" aria-hidden="true">
          {guides.x === null ? null : <i className="guideX" style={{ left: guides.x * stage.scale }} />}
          {guides.y === null ? null : <i className="guideY" style={{ top: guides.y * stage.scale }} />}
        </div>
      </div>
      {showsFloat ? (
        <div
          className="obsFloat"
          ref={floatRef}
          role="region"
          aria-label={t("obsConfig.blockSettings")}
          onPointerUp={() => requestAnimationFrame(() => placeRef.current())}
        >
          {children}
        </div>
      ) : null}
    </div>
  );
}
