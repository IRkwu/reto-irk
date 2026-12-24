import { FORMATS, STAGE_EDGE, STAGE_WIDTH } from "./overlayLayout.js";

const GAP = 14;
const TOUCH = 10;
const NEAR = 70;
const SNAP = 14;

export function placeAt(own, format, { x, y, w, h }) {
  const total = FORMATS[format];
  const middleX = x + w / 2;
  const middleY = y + h / 2;
  const nextH = middleX < STAGE_WIDTH / 3 ? "left" : middleX > (STAGE_WIDTH * 2) / 3 ? "right" : "center";
  const nextV = middleY < total / 2 ? "top" : "bottom";
  const offsets = { left: x, right: STAGE_WIDTH - x - w, center: middleX - STAGE_WIDTH / 2 };

  return {
    ...own,
    h: nextH,
    v: nextV,
    x: Math.round(offsets[nextH]),
    y: Math.round(nextV === "top" ? y : total - y - h),
  };
}

export function snap(value, length, total) {
  const marks = [
    [STAGE_EDGE, STAGE_EDGE],
    [total - STAGE_EDGE - length, total - STAGE_EDGE],
    [total / 2 - length / 2, total / 2],
  ];
  const mark = marks.find(([position]) => Math.abs(position - value) < SNAP);
  return mark ? { value: mark[0], guide: mark[1] } : { value, guide: null };
}

export function moveBox(box, dx, dy, format) {
  const total = FORMATS[format];
  const x = snap(Math.min(Math.max(0, box.x + dx), STAGE_WIDTH - box.w), box.w, STAGE_WIDTH);
  const y = snap(Math.min(Math.max(0, box.y + dy), total - box.h), box.h, total);
  return { box: { ...box, x: x.value, y: y.value }, guides: { x: x.guide, y: y.guide } };
}

export function nudgeBox(box, dx, dy, format) {
  return {
    ...box,
    x: Math.min(Math.max(0, box.x + dx), STAGE_WIDTH - box.w),
    y: Math.min(Math.max(0, box.y + dy), FORMATS[format] - box.h),
  };
}

export function resizeFrom(own, size, box, dx, dy) {
  const sx = own.h === "right" ? -1 : 1;
  const sy = own.v === "bottom" ? -1 : 1;
  const factor = 1 + (sx * dx * box.w + sy * dy * box.h) / (box.w ** 2 + box.h ** 2);
  return Math.min(2, Math.max(0.3, Math.round(size * factor * 20) / 20));
}

function leftOf({ own, w }) {
  const edges = { left: own.x, right: STAGE_WIDTH - own.x - w, center: STAGE_WIDTH / 2 + own.x - w / 2 };
  return edges[own.h];
}

function shareColumns(a, b) {
  return leftOf(a) < leftOf(b) + b.w + TOUCH && leftOf(b) < leftOf(a) + a.w + TOUCH;
}

function sameCorner(a, b) {
  return a.h === b.h && a.v === b.v;
}

function neighbourAbove(id, before) {
  const mine = before.find((item) => item.id === id);
  if (!mine) {
    return null;
  }
  const above = before
    .filter((item) => item.id !== id && sameCorner(item.own, mine.own) && item.own.y + item.h <= mine.own.y)
    .sort((a, b) => b.own.y - a.own.y)[0];
  return above && mine.own.y - above.own.y - above.h < NEAR ? above.id : null;
}

export function clearOverlaps(layout, sizes, before = []) {
  const total = FORMATS[layout.format];
  const boxes = sizes
    .map(({ id, w, h }) => ({ id, w, h, own: { ...layout.blocks[id] } }))
    .sort((a, b) => a.own.y - b.own.y);

  boxes.forEach((box, index) => {
    const { own, w, h } = box;
    const aboveId = neighbourAbove(box.id, before);
    const above = boxes.find((item) => item.id === aboveId && sameCorner(item.own, own));

    if (above) {
      own.y = above.own.y + above.h + GAP;
    }
    boxes.slice(0, index).forEach((other) => {
      const touches =
        own.v === other.own.v &&
        shareColumns(box, other) &&
        own.y < other.own.y + other.h + TOUCH &&
        other.own.y < own.y + h + TOUCH;

      if (!touches) {
        return;
      }
      const below = other.own.y + other.h + GAP;
      if (below + h <= total || own.h !== other.own.h || own.h === "center") {
        own.y = below;
        return;
      }
      own.y = other.own.y;
      own.x = other.own.x + other.w + GAP;
    });
    own.y = Math.max(0, Math.min(own.y, total - h));
    own.x = own.h === "center" ? own.x : Math.max(0, Math.min(own.x, STAGE_WIDTH - w));
  });

  boxes
    .filter(({ own }) => own.v === "bottom" && own.h !== "center")
    .forEach((low) => {
      boxes
        .filter(({ own }) => own.v === "top" && own.h === low.own.h)
        .forEach((high) => {
          const vertical = high.own.y + high.h + TOUCH > total - low.own.y - low.h;
          const horizontal =
            low.own.x < high.own.x + high.w + TOUCH && high.own.x < low.own.x + low.w + TOUCH;
          if (vertical && horizontal) {
            low.own.x = high.own.x + high.w + GAP;
          }
        });
    });

  return {
    ...layout,
    blocks: { ...layout.blocks, ...Object.fromEntries(boxes.map(({ id, own }) => [id, own])) },
  };
}

export function measureBlocks(scene, layout) {
  return [...scene.querySelectorAll(":scope > [data-block]")].map((node) => ({
    id: node.dataset.block,
    own: layout.blocks[node.dataset.block],
    w: node.offsetWidth,
    h: node.offsetHeight,
  }));
}

export function fitStage(width, height, format) {
  const total = FORMATS[format];
  const scale = Math.min(width / STAGE_WIDTH, height / total);
  return {
    scale,
    left: (width - STAGE_WIDTH * scale) / 2,
    top: (height - total * scale) / 2,
    width: STAGE_WIDTH * scale,
    height: total * scale,
  };
}
