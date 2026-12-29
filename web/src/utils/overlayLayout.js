import { OVERLAY_THEMES } from "./overlayLook.js";

export const STAGE_WIDTH = 1920;
export const STAGE_EDGE = 28;
export const FORMATS = { "16:9": 1080, "4:3": 1440, "21:9": 823, "32:9": 540, "1:1": 1920 };
export const STYLES = ["original", "expedition", "scoreboard", "tek", "card", "hud"];
export const BLOCKS = ["title", "lives", "tames", "players", "pending", "alerts"];
export const ALERT_KINDS = ["dino_tamed", "dino_untamed", "life_increased", "life_decreased"];
export const SOUND_KINDS = [...ALERT_KINDS, "challenge_completed", "challenge_lost"];

export const STYLE_SCALES = {
  original: { title: 1.4, lives: 1, tames: 1.35, players: 1.2, pending: 1.05, alerts: 1.15 },
  expedition: { title: 0.85, lives: 1, tames: 0.8, players: 0.85, pending: 0.8, alerts: 0.9 },
  scoreboard: { title: 0.9, lives: 1.15, tames: 1.05, players: 1.15, pending: 1.05, alerts: 1.15 },
  tek: { title: 0.95, lives: 1.05, tames: 0.85, players: 0.9, pending: 0.95, alerts: 0.95 },
  card: { title: 0.8, lives: 0.9, tames: 0.75, players: 1.15, pending: 1.1, alerts: 0.85 },
  hud: { title: 1.2, lives: 0.9, tames: 1.15, players: 0.95, pending: 1.05, alerts: 1 },
};

export const RANGES = {
  size: [0.3, 2, 0.05],
  background: [0, 1, 0.1],
  opacity: [0.1, 1, 0.1],
  max: [1, 5, 1],
  seconds: [2, 30, 1],
  warning: [0, 10, 1],
  amount: [1, 6, 1],
  every: [3, 60, 1],
  volume: [0.1, 1, 0.1],
};

const SIDES = [null, "left", "center", "right"];
const ALIGNS = [null, "spread", "left", "center", "right"];
const TOGGLES = [null, true, false];

const OPTIONS = {
  h: ["left", "center", "right"],
  v: ["top", "bottom"],
  side: SIDES,
  align: ALIGNS,
  image: TOGGLES,
  bar: TOGGLES,
  list: ["list", "row"],
  form: ["number", "bar", "hearts"],
  show: ["all", "photo", "name"],
  figure: ["done", "left", "percent"],
  owner: ["own", "all"],
  enterFrom: ["left", "right", "top", "bottom"],
  animation: ["slide", "grow", "flip", "fade"],
  stripe: ["left", "right", "top", "bottom", "none"],
  newest: ["first", "last"],
};

function block(own) {
  return {
    visible: true,
    h: "left",
    v: "top",
    x: STAGE_EDGE,
    y: STAGE_EDGE,
    size: 1,
    background: 1,
    opacity: 1,
    side: null,
    ...own,
  };
}

export function createLayout(style = "original", theme = "obsidian") {
  return {
    style,
    theme,
    format: "16:9",
    blocks: {
      title: block({ align: null, map: true, zone: false, image: null }),
      players: block({ y: 116, list: "list", show: "all", count: false }),
      pending: block({
        y: 420,
        align: null,
        owner: "own",
        list: "list",
        show: "all",
        count: true,
        amount: 3,
        every: 8,
      }),
      alerts: block({
        h: "right",
        align: null,
        enterFrom: "right",
        animation: "slide",
        max: 3,
        seconds: 5,
        newest: "first",
        lives: true,
        stripe: "left",
        kinds: Object.fromEntries(ALERT_KINDS.map((kind) => [kind, true])),
        sound: false,
        volume: 0.6,
        sounds: Object.fromEntries(SOUND_KINDS.map((kind) => [kind, "none"])),
      }),
      lives: block({ v: "bottom", align: null, form: "number", initial: true, warning: 3 }),
      tames: block({ h: "right", v: "bottom", align: null, figure: "done", bar: null, last: false }),
    },
  };
}

function isRecord(value) {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function readField(name, value, fallback) {
  if (isRecord(fallback)) {
    const source = isRecord(value) ? value : {};
    return Object.fromEntries(
      Object.entries(fallback).map(([key, base]) => [
        key,
        typeof source[key] === typeof base ? source[key] : base,
      ])
    );
  }
  if (OPTIONS[name]) {
    return OPTIONS[name].includes(value) ? value : fallback;
  }
  if (typeof fallback === "number") {
    if (!Number.isFinite(value)) {
      return fallback;
    }
    const [min, max] = RANGES[name] || [-STAGE_WIDTH, STAGE_WIDTH];
    return clamp(value, min, max);
  }
  return typeof value === typeof fallback ? value : fallback;
}

export function normalizeLayout(raw) {
  const base = createLayout();
  const source = isRecord(raw) ? raw : {};
  const blocks = isRecord(source.blocks) ? source.blocks : {};

  return {
    style: STYLES.includes(source.style) ? source.style : base.style,
    theme: Object.hasOwn(OVERLAY_THEMES, source.theme) ? source.theme : base.theme,
    format: Object.hasOwn(FORMATS, source.format) ? source.format : base.format,
    blocks: Object.fromEntries(
      Object.entries(base.blocks).map(([id, fields]) => {
        const own = isRecord(blocks[id]) ? blocks[id] : {};
        return [
          id,
          Object.fromEntries(
            Object.entries(fields).map(([name, fallback]) => [name, readField(name, own[name], fallback)])
          ),
        ];
      })
    ),
  };
}

export function stepValue(name, value, direction) {
  const [min, max, step] = RANGES[name];
  return clamp(Math.round((value + direction * step) * 100) / 100, min, max);
}

export function showsImage(layout) {
  return layout.blocks.title.image ?? layout.style !== "original";
}

export function showsBar(layout) {
  return layout.blocks.tames.bar ?? !["original", "hud"].includes(layout.style);
}

export function canSpread(id, layout) {
  if (id === "pending") {
    return layout.blocks.pending.count;
  }
  return id === "tames" && !["original", "hud"].includes(layout.style);
}

export function photoSide(id, layout) {
  const own = layout.blocks[id];
  const followsEdge =
    ["title", "players", "pending"].includes(id) || ["scoreboard", "tek", "hud"].includes(layout.style);
  const fallback = own.h === "right" && followsEdge ? "right" : "left";

  if (id === "pending" && own.show === "photo") {
    return own.side || (own.h === "center" ? "center" : fallback);
  }
  return own.side && own.side !== "center" ? own.side : fallback;
}

export function iconSide(id, layout) {
  const { side } = layout.blocks[id];
  if (layout.style === "hud") {
    return side || "center";
  }
  return side === "right" ? "right" : "left";
}

export function wordsAlign(id, layout) {
  const own = layout.blocks[id];

  if (id === "pending") {
    const align = own.align || "spread";
    if (own.count || align !== "spread") {
      return align;
    }
    return photoSide(id, layout) === "right" ? "right" : "left";
  }
  if (own.align && (own.align !== "spread" || canSpread(id, layout))) {
    return own.align;
  }
  if (id === "title") {
    return own.h;
  }
  if (id === "alerts") {
    return layout.style === "card" ? "center" : photoSide(id, layout);
  }
  if (id === "tames" && layout.style === "original") {
    return own.h;
  }
  if (canSpread(id, layout)) {
    return "spread";
  }
  return iconSide(id, layout);
}

export function blockClassName(id, layout) {
  const own = layout.blocks[id];
  const names = [id === "pending" ? "ov-players ov-pending" : `ov-${id}`, `ov-at-${own.h}`];

  if (["title", "players", "pending", "alerts"].includes(id)) {
    names.push(`ov-photo-${photoSide(id, layout)}`);
  }
  if (id !== "players") {
    names.push(`ov-words-${wordsAlign(id, layout)}`);
  }
  if (id === "lives" || id === "tames") {
    names.push(`ov-icon-${iconSide(id, layout)}`);
  }
  if (id === "alerts") {
    names.push(`ov-from-${own.enterFrom}`, `ov-enter-${own.animation}`, `ov-stripe-${own.stripe}`);
  }
  return names.join(" ");
}

export function blockStyle(id, layout) {
  const own = layout.blocks[id];
  const place =
    own.h === "center"
      ? { left: "50%", transform: `translateX(calc(-50% + ${own.x}px))` }
      : { [own.h]: `${own.x}px` };

  return {
    ...place,
    [own.v]: `${own.y}px`,
    opacity: own.opacity,
    "--ov-size": own.size,
    "--ov-fill": own.background,
    "--ov-scale": STYLE_SCALES[layout.style][id],
  };
}
