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

function topOf({ own, h, total }) {
  return own.v === "top" ? own.y : total - own.y - h;
}

function separation(a, b) {
  const [aLeft, bLeft, aTop, bTop] = [leftOf(a), leftOf(b), topOf(a), topOf(b)];
  return Math.max(bLeft - aLeft - a.w, aLeft - bLeft - b.w, bTop - aTop - a.h, aTop - bTop - b.h);
}

function touches(a, b, before) {
  const [oldA, oldB] = [a, b].map(({ id }) => before.find((item) => item.id === id));
  const previous = oldA && oldB ? separation(oldA, oldB) : TOUCH;
  if (previous < 0) {
    return false;
  }
  return separation(a, b) < (previous < TOUCH ? 0 : TOUCH);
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
  const gap = above && mine.own.y - above.own.y - above.h;
  return above && gap < NEAR ? { id: above.id, gap } : null;
}

export function clearOverlaps(layout, sizes, before = []) {
  const total = FORMATS[layout.format];
  const boxes = sizes
    .map(({ id, w, h }) => ({ id, w, h, total, own: { ...layout.blocks[id] } }))
    .sort((a, b) => a.own.y - b.own.y);

  boxes.forEach((box, index) => {
    const { own, w, h } = box;
    const neighbour = neighbourAbove(box.id, before);
    const above = boxes.find((item) => item.id === neighbour?.id && sameCorner(item.own, own));

    if (above) {
      own.y = above.own.y + above.h + neighbour.gap;
    }
    boxes.slice(0, index).forEach((other) => {
      if (own.v !== other.own.v || !touches(box, other, before)) {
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
          if (touches(low, high, before)) {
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
  const total = FORMATS[layout.format];
  return [...scene.querySelectorAll(":scope > [data-block]")].map((node) => ({
    id: node.dataset.block,
    own: layout.blocks[node.dataset.block],
    w: node.offsetWidth,
    h: node.offsetHeight,
    total,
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
