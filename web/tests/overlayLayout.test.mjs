import assert from "node:assert/strict";
import { test } from "node:test";
import {
  BLOCKS,
  STYLES,
  STYLE_SCALES,
  alignOf,
  blockClassName,
  blockStyle,
  createLayout,
  listClassName,
  normalizeLayout,
  stepValue,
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

test("un diseño guardado con Cromo pasa a Primitivo y conserva sus bloques", () => {
  const layout = withBlock("title", { x: 120, size: 1.35 }, "primitive");
  assert.deepEqual(normalizeLayout({ ...layout, style: "card" }), layout);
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
    ["16:9", "obsidian", 2, 1, 8, "left", "photo", true]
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

test("sin elegir alineación, cada bloque usa la de su estilo y su borde", () => {
  assert.equal(alignOf("title", withBlock("title", { h: "right" })), "right");
  assert.equal(alignOf("title", withBlock("title", { h: "center" })), "center");
  assert.equal(alignOf("title", withBlock("title", { h: "center" }, "tek")), "left");
  assert.equal(alignOf("alerts", createLayout("original")), "left");
  assert.equal(alignOf("alerts", createLayout("hud")), "right");
  assert.equal(alignOf("alerts", createLayout("primitive")), "center");
  assert.equal(alignOf("tames", createLayout("original")), "right");
  assert.equal(alignOf("tames", createLayout("tek")), "left");
});

test("los tameos se separan a los extremos salvo al centrarlos", () => {
  assert.match(blockClassName("tames", createLayout("tek")), /ov-words-spread/);
  assert.match(blockClassName("tames", withBlock("tames", { align: "center" }, "tek")), /ov-words-center/);
});

test("un diseño con las alineaciones anteriores conserva su lado", () => {
  const upgrade = (id, fields, style = "original") => normalizeLayout({ style, blocks: { [id]: fields } }).blocks[id];
  assert.equal(upgrade("title", { side: null, align: "right" }).align, "right");
  assert.equal(upgrade("title", { side: "left", align: "right" }).align, "left");
  assert.equal(upgrade("tames", { side: null, align: "spread" }).align, null);
  assert.equal(upgrade("alerts", { side: null, align: null, stripe: "right" }).align, "right");
  assert.equal(upgrade("alerts", { side: null, align: null, stripe: "right" }, "tek").align, null);
  assert.equal(upgrade("pending", { side: null, align: null }).total, "apart");
  assert.equal(upgrade("pending", { side: null, align: "right" }).total, "beside");
});

test("clases y posición de un bloque", () => {
  assert.equal(
    blockClassName("alerts", createLayout()),
    "ov-alerts ov-at-right ov-words-left ov-photo-left ov-from-right ov-enter-slide"
  );
  assert.equal(
    blockClassName("pending", createLayout()),
    "ov-players ov-pending ov-at-left ov-words-left ov-photo-left ov-total-apart"
  );
  assert.equal(blockClassName("players", createLayout()), "ov-players ov-at-left ov-words-left ov-photo-left");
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
  Object.entries(STYLE_SCALES).forEach(([style, scales]) => {
    Object.entries(scales).forEach(([id, scale]) => {
      assert.equal(blockStyle(id, createLayout(style))["--ov-scale"], scale);
    });
  });
});

test("los dinos van en lista, fila o dos columnas, y solo con foto forman una galería", () => {
  const classOf = (fields, style) => listClassName("pending", withBlock("pending", fields, style));
  assert.equal(classOf({ list: "grid" }), "ov-list ov-show-all ov-grid ov-lined");
  assert.equal(classOf({ list: "grid", show: "photo" }), "ov-gallery ov-gallery-grid");
  assert.equal(classOf({ list: "row" }), "ov-row ov-show-all");
  assert.equal(classOf({ list: "row" }, "tek"), "ov-row ov-show-all ov-lined");
});
