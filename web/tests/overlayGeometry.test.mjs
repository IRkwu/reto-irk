import assert from "node:assert/strict";
import { test } from "node:test";
import {
  clearOverlaps,
  fitStage,
  moveBox,
  nudgeBox,
  placeAt,
  resizeFrom,
} from "../src/utils/overlayGeometry.js";
import { createLayout, FORMATS } from "../src/utils/overlayLayout.js";

const own = createLayout().blocks.title;

function sizesOf(layout, sizes) {
  const total = FORMATS[layout.format];
  return Object.entries(sizes).map(([id, [w, h]]) => ({ id, own: layout.blocks[id], w, h, total }));
}

test("un bloque se ancla al tercio y a la mitad donde queda", () => {
  const box = { w: 300, h: 100 };
  const anchor = (x, y) => {
    const { h, v, x: dx, y: dy } = placeAt(own, "16:9", { ...box, x, y });
    return [h, v, dx, dy];
  };
  assert.deepEqual(anchor(28, 28), ["left", "top", 28, 28]);
  assert.deepEqual(anchor(1592, 952), ["right", "bottom", 28, 28]);
  assert.deepEqual(anchor(810, 40), ["center", "top", 0, 40]);
});

test("arrastrar no sale de la pantalla y se imanta a los márgenes y al centro", () => {
  const box = { x: 500, y: 500, w: 300, h: 100 };
  assert.deepEqual(moveBox(box, -9999, 9999, "16:9").box, { ...box, x: 0, y: 980 });
  assert.deepEqual(moveBox(box, -465, 0, "16:9"), { box: { ...box, x: 28, y: 490 }, guides: { x: 28, y: 540 } });
  assert.deepEqual(moveBox(box, 100, 100, "16:9"), { box: { ...box, x: 600, y: 600 }, guides: { x: null, y: null } });
  assert.deepEqual(nudgeBox(box, 4, -4, "16:9"), { ...box, x: 504, y: 496 });
});

test("el tamaño crece hacia el lado libre", () => {
  const box = { w: 300, h: 100 };
  assert.equal(resizeFrom({ h: "left", v: "top" }, 1, box, 300, 100), 2);
  assert.equal(resizeFrom({ h: "right", v: "bottom" }, 1, box, 150, 50), 0.5);
  assert.equal(resizeFrom({ h: "left", v: "top" }, 1, box, -9999, 0), 0.3);
});

test("los bloques que se pisan se separan sin salir de la pantalla", () => {
  const layout = createLayout();
  layout.blocks.players.y = 29;
  layout.blocks.pending.y = 30;
  const sizes = { title: [300, 70], players: [170, 270], pending: [180, 230], lives: [220, 80] };
  const next = clearOverlaps(layout, sizesOf(layout, sizes));
  assert.deepEqual([next.blocks.title.y, next.blocks.players.y, next.blocks.pending.y], [28, 112, 396]);
  assert.equal(layout.blocks.players.y, 29);
  assert.deepEqual(clearOverlaps(next, sizesOf(next, sizes)), next);
});

test("sin sitio debajo pasa al lado y nada queda fuera", () => {
  const layout = { ...createLayout(), format: "32:9" };
  layout.blocks.players.y = 29;
  layout.blocks.pending.y = 30;
  const next = clearOverlaps(
    layout,
    sizesOf(layout, { title: [300, 70], players: [170, 270], pending: [180, 230], lives: [220, 130] })
  );
  assert.deepEqual([next.blocks.pending.x, next.blocks.pending.y], [212, 112]);
  assert.equal(next.blocks.lives.x, 28 + 170 + 14);
});

test("el de abajo sigue al de arriba cuando este crece", () => {
  const layout = createLayout();
  layout.blocks.players.y = 112;
  const before = sizesOf(layout, { title: [300, 70], players: [170, 270] });
  const after = clearOverlaps(layout, sizesOf(layout, { title: [300, 40], players: [170, 270] }), before);
  assert.equal(after.blocks.players.y, 82);
});

test("sin cambios de tamaño cada bloque se queda donde se colocó", () => {
  [0, 4, 30, 69, -6].forEach((gap) => {
    const layout = createLayout();
    layout.blocks.players.y = 98 + gap;
    const sizes = sizesOf(layout, { title: [300, 70], players: [170, 270] });
    assert.deepEqual(clearOverlaps(layout, sizes, sizes), layout, `separación ${gap}`);
  });
});

test("la separación se conserva cuando el de arriba crece", () => {
  [0, 4, 30, 69].forEach((gap) => {
    const layout = createLayout();
    layout.blocks.players.y = 98 + gap;
    const before = sizesOf(layout, { title: [300, 70], players: [170, 270] });
    const after = clearOverlaps(layout, sizesOf(layout, { title: [300, 90], players: [170, 270] }), before);
    assert.equal(after.blocks.players.y, 118 + gap, `separación ${gap}`);
  });
});

test("dos esquinas casi pegadas solo se separan si pasan a pisarse", () => {
  const layout = createLayout();
  Object.assign(layout.blocks.players, { h: "center", x: -543, y: 28 });
  const before = sizesOf(layout, { title: [300, 70], players: [170, 270] });
  assert.deepEqual(clearOverlaps(layout, before, before), layout);
  const after = clearOverlaps(layout, sizesOf(layout, { title: [320, 70], players: [170, 270] }), before);
  assert.equal(after.blocks.players.y, 112);
});

test("uno de abajo casi pegado a uno de arriba solo se aparta si pasan a pisarse", () => {
  const layout = createLayout();
  Object.assign(layout.blocks.players, { v: "bottom", y: 708 });
  const before = sizesOf(layout, { title: [300, 70], players: [170, 270] });
  assert.deepEqual(clearOverlaps(layout, before, before), layout);
  const after = clearOverlaps(layout, sizesOf(layout, { title: [300, 80], players: [170, 270] }), before);
  assert.deepEqual([after.blocks.players.x, after.blocks.players.y], [28 + 300 + 14, 708]);
});

test("al cambiar de formato el de abajo se aparta del de arriba con el que choca", () => {
  const layout = createLayout();
  const sizes = { title: [300, 70], players: [170, 270], lives: [220, 130] };
  const wide = { ...layout, format: "32:9" };
  const after = clearOverlaps(wide, sizesOf(wide, sizes), sizesOf(layout, sizes));
  assert.deepEqual([after.blocks.lives.x, after.blocks.lives.y], [28 + 170 + 14, 28]);
});

test("la pantalla se ajusta y se centra", () => {
  assert.deepEqual(fitStage(1920, 1080, "16:9"), { scale: 1, left: 0, top: 0, width: 1920, height: 1080 });
  assert.deepEqual(fitStage(1920, 1200, "16:9").top, 60);
});
