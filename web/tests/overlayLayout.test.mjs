import assert from "node:assert/strict";
import { test } from "node:test";
import {
  BLOCKS,
  STYLES,
  STYLE_SCALES,
  blockClassName,
  blockStyle,
  createLayout,
  normalizeLayout,
  photoSide,
  stepValue,
  wordsAlign,
} from "../src/utils/overlayLayout.js";

function withBlock(id, fields, style = "original") {
  const layout = createLayout(style);
  return { ...layout, blocks: { ...layout.blocks, [id]: { ...layout.blocks[id], ...fields } } };
}

test("un diseño vacío, roto o antiguo se completa con el inicial", () => {
  for (const raw of [null, undefined, [], "x", {}, { style: "clean", blocks: { title: 4, extra: {} } }]) {
    assert.deepEqual(normalizeLayout(raw), createLayout());
  }
});

test("un diseño válido no cambia al normalizarlo", () => {
  const layout = withBlock(
    "alerts",
    { sound: true, sounds: { ...createLayout().blocks.alerts.sounds, dino_tamed: "steel" }, x: -40, size: 1.35 },
    "tek"
  );
  assert.deepEqual(normalizeLayout(JSON.parse(JSON.stringify(layout))), layout);
});

test("los valores fuera de rango se limitan y los desconocidos vuelven al inicial", () => {
  const layout = normalizeLayout({
    format: "toString",
    theme: "url(x)",
    blocks: {
      pending: { size: 9, amount: 0, every: "8", h: "middle", show: "photo", visible: "si" },
      alerts: { kinds: { dino_tamed: false, life_decreased: "no", other: true } },
    },
  });
  const { pending, alerts } = layout.blocks;
  assert.deepEqual(
    [layout.format, layout.theme, pending.size, pending.amount, pending.every, pending.h, pending.show, pending.visible],
    ["16:9", "graphite", 2, 1, 8, "left", "photo", true]
  );
  assert.deepEqual(alerts.kinds, {
    dino_tamed: false,
    dino_untamed: true,
    life_increased: true,
    life_decreased: true,
  });
});

test("los pasos respetan el rango y no acumulan decimales", () => {
  assert.equal(stepValue("size", 1.1, 1), 1.15);
  assert.equal(stepValue("size", 2, 1), 2);
  assert.equal(stepValue("warning", 0, -1), 0);
  assert.equal(stepValue("volume", 0.3, -1), 0.2);
});

test("Por tamear separa título y total salvo sin título", () => {
  assert.equal(wordsAlign("pending", createLayout("original")), "spread");
  assert.equal(wordsAlign("pending", createLayout("tek")), "spread");
  assert.equal(wordsAlign("pending", withBlock("pending", { count: false })), "left");
  assert.equal(wordsAlign("pending", withBlock("pending", { count: false, side: "right" })), "right");
  assert.equal(wordsAlign("pending", withBlock("pending", { align: "center" })), "center");
});

test("el centro de la foto solo vale cuando se ve sola", () => {
  assert.equal(photoSide("pending", withBlock("pending", { show: "photo", side: "center" })), "center");
  assert.equal(photoSide("pending", withBlock("pending", { show: "all", side: "center" })), "left");
  assert.equal(photoSide("pending", withBlock("pending", { show: "photo", h: "center" })), "center");
  assert.equal(photoSide("players", withBlock("players", { h: "right" })), "right");
  assert.equal(photoSide("alerts", createLayout("original")), "left");
  assert.equal(photoSide("alerts", createLayout("hud")), "right");
});

test("Tameos solo se separa en los estilos que lo admiten", () => {
  assert.equal(wordsAlign("tames", createLayout("expedition")), "spread");
  assert.equal(wordsAlign("tames", withBlock("tames", { align: "spread" }, "original")), "right");
  assert.equal(wordsAlign("tames", withBlock("tames", { align: "spread" }, "hud")), "center");
});

test("clases y posición de un bloque", () => {
  assert.equal(
    blockClassName("alerts", createLayout()),
    "ov-alerts ov-at-right ov-photo-left ov-words-left ov-from-right ov-enter-slide ov-stripe-left"
  );
  assert.equal(
    blockClassName("pending", createLayout()),
    "ov-players ov-pending ov-at-left ov-photo-left ov-words-spread"
  );
  assert.equal(blockClassName("players", createLayout()), "ov-players ov-at-left ov-photo-left");
  const moved = withBlock("lives", { h: "center", v: "bottom", x: -12, y: 28, size: 1.2, background: 0, opacity: 0.5 });
  assert.deepEqual(blockStyle("lives", moved), {
    left: "50%",
    transform: "translateX(calc(-50% + -12px))",
    bottom: "28px",
    opacity: 0.5,
    "--ov-size": 1.2,
    "--ov-fill": 0,
    "--ov-scale": 1,
  });
});

test("cada estilo tiene un factor de tamaño para los seis bloques", () => {
  assert.deepEqual(Object.keys(STYLE_SCALES), STYLES);
  for (const style of STYLES) {
    assert.deepEqual(Object.keys(STYLE_SCALES[style]), BLOCKS);
    assert.ok(Object.values(STYLE_SCALES[style]).every((scale) => scale > 0));
  }
});

test("cada bloque lleva el factor de su estilo", () => {
  const scaleOf = (id, style) => blockStyle(id, createLayout(style))["--ov-scale"];
  assert.equal(scaleOf("title", "original"), 1.4);
  assert.equal(scaleOf("title", "expedition"), 0.85);
  assert.equal(scaleOf("lives", "scoreboard"), 1.15);
  assert.equal(scaleOf("pending", "tek"), 0.95);
  assert.equal(scaleOf("tames", "card"), 0.75);
  assert.equal(scaleOf("players", "hud"), 0.95);
});
