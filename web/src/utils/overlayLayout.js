import { OVERLAY_THEMES } from "./overlayLook.js";

export const STAGE_WIDTH = 1920;
export const STAGE_EDGE = 28;
export const FORMATS = { "16:9": 1080, "4:3": 1440, "21:9": 823, "32:9": 540, "1:1": 1920 };
export const STYLES = ["original", "expedition", "scoreboard", "tek", "primitive", "hud"];
const RENAMED_STYLES = { card: "primitive" };
const STYLES_WITH_LINED_ROWS = ["expedition", "scoreboard", "tek"];
const STYLES_WITH_PLAIN_TAMES = ["original", "hud"];
export const BLOCKS = ["title", "lives", "tames", "players", "pending", "alerts"];
export const ALERT_KINDS = ["dino_tamed", "dino_untamed", "life_increased", "life_decreased"];
export const SOUND_KINDS = [...ALERT_KINDS, "challenge_completed", "challenge_lost"];

export const STYLE_SCALES = {
  original: { title: 1.4, lives: 1, tames: 1.35, players: 1.05, pending: 1.05, alerts: 1.15 },
  expedition: { title: 0.85, lives: 0.95, tames: 0.83, players: 0.95, pending: 0.87, alerts: 0.9 },
  scoreboard: { title: 0.97, lives: 1.15, tames: 1.05, players: 1.3, pending: 1.1, alerts: 1.15 },
  tek: { title: 1, lives: 1.02, tames: 0.88, players: 1, pending: 0.95, alerts: 0.95 },
  primitive: { title: 0.82, lives: 0.95, tames: 0.7, players: 1.12, pending: 1.05, alerts: 0.85 },
  hud: { title: 1.1, lives: 1.08, tames: 1, players: 1.15, pending: 0.98, alerts: 0.95 },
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

export const ALIGNS = ["left", "center", "right"];
const TOGGLES = [null, true, false];

const OPTIONS = {
  h: ["left", "center", "right"],
  v: ["top", "bottom"],
  align: [null, ...ALIGNS],
  total: ["apart", "beside"],
  bar: TOGGLES,
  list: ["list", "grid", "row"],
  form: ["number", "bar", "hearts"],
  show: ["all", "photo", "name"],
  figure: ["done", "left", "percent"],
  owner: ["own", "all"],
  enterFrom: ["left", "right", "top", "bottom"],
  animation: ["slide", "grow", "flip", "fade"],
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
    align: null,
    ...own,
  };
}

export function createLayout(style = "original", theme = "obsidian") {
  return {
    style,
    theme,
    format: "16:9",
    blocks: {
      title: block({ map: true, zone: false, image: true }),
      players: block({ y: 116, list: "list", show: "all", count: false }),
      pending: block({
        y: 420,
        owner: "own",
        list: "list",
        show: "all",
        count: true,
        total: "apart",
        amount: 3,
        every: 8,
      }),
      alerts: block({
        h: "right",
        enterFrom: "right",
        animation: "slide",
        max: 3,
        seconds: 5,
        newest: "first",
        lives: true,
        kinds: Object.fromEntries(ALERT_KINDS.map((kind) => [kind, true])),
        sound: false,
        volume: 0.6,
        sounds: Object.fromEntries(SOUND_KINDS.map((kind) => [kind, "none"])),
      }),
      lives: block({ v: "bottom", form: "number", initial: true, warning: 3 }),
      tames: block({ h: "right", v: "bottom", figure: "done", bar: null, last: false }),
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

function upgradeBlock(id, style, own) {
  if (!Object.hasOwn(own, "side")) {
    return own;
  }
  const words = own.align === "spread" ? null : own.align;
  const stripe = id === "alerts" && style === "original" && own.stripe === "right" ? "right" : null;
  return { ...own, align: own.side || stripe || words, total: words ? "beside" : "apart" };
}

export function normalizeLayout(raw) {
  const base = createLayout();
  const source = isRecord(raw) ? raw : {};
  const blocks = isRecord(source.blocks) ? source.blocks : {};
  const style = RENAMED_STYLES[source.style] || source.style;

  return {
    style: STYLES.includes(style) ? style : base.style,
    theme: Object.hasOwn(OVERLAY_THEMES, source.theme) ? source.theme : base.theme,
    format: Object.hasOwn(FORMATS, source.format) ? source.format : base.format,
    blocks: Object.fromEntries(
      Object.entries(base.blocks).map(([id, fields]) => {
        const own = isRecord(blocks[id]) ? upgradeBlock(id, style, blocks[id]) : {};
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

export function showsBar(layout) {
  return layout.blocks.tames.bar ?? !STYLES_WITH_PLAIN_TAMES.includes(layout.style);
}

function centersByEdge(id, layout) {
  const own = layout.blocks[id];

  if (id === "title") {
    return !own.image || ["original", "primitive"].includes(layout.style);
  }
  if (id === "players") {
    return own.show === "name";
  }
  if (id === "pending") {
    return own.list === "row" || own.show !== "all";
  }
  return id === "tames" && layout.style === "original";
}

function defaultAlign(id, layout) {
  if (id === "alerts" && layout.style === "primitive") {
    return "center";
  }
  const followsEdge =
    ["title", "players", "pending"].includes(id) ||
    (id === "alerts" && ["scoreboard", "tek", "hud"].includes(layout.style)) ||
    (id === "tames" && layout.style === "original");
  const { h } = layout.blocks[id];
  return followsEdge && (h !== "center" || centersByEdge(id, layout)) ? h : "left";
}

export function alignOf(id, layout) {
  return layout.blocks[id].align || defaultAlign(id, layout);
}

function wordsClass(id, layout) {
  const align = alignOf(id, layout);
  const isSpread = id === "tames" && align !== "center" && !STYLES_WITH_PLAIN_TAMES.includes(layout.style);
  return `ov-words-${isSpread ? "spread" : align}`;
}

export function blockClassName(id, layout) {
  const own = layout.blocks[id];
  const align = alignOf(id, layout);
  const side = align === "right" ? "right" : "left";
  const names = [
    id === "pending" ? "ov-players ov-pending" : `ov-${id}`,
    `ov-at-${own.h}`,
    wordsClass(id, layout),
  ];

  if (id === "lives" || id === "tames") {
    names.push(`ov-icon-${side}`);
  } else {
    names.push(`ov-photo-${side}`);
  }
  if (id === "title" && own.image) {
    names.push("ov-with-map");
  }
  if (id === "pending") {
    names.push(`ov-total-${own.total}`);
  }
  if (id === "alerts") {
    names.push(`ov-from-${own.enterFrom}`, `ov-enter-${own.animation}`);
  }
  return names.join(" ");
}

export function listClassName(id, layout) {
  const { list, show } = layout.blocks[id];
  if (id === "pending" && show === "photo") {
    return `ov-gallery ov-gallery-${list}`;
  }
  const names = [list === "row" ? "ov-row" : "ov-list", `ov-show-${show}`];
  if (list === "grid") {
    names.push("ov-grid");
  }
  if (list !== "row" || STYLES_WITH_LINED_ROWS.includes(layout.style)) {
    names.push("ov-lined");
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
