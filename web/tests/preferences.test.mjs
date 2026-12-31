import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";
import {
  bannerOf,
  bannerPayload,
  BANNERS,
  looksSame,
  shouldSendBanner,
  withTone,
} from "../src/utils/playerBanner.js";
import { getStoredThemeId } from "../src/utils/themes.js";
import { getStoredStyleId } from "../src/utils/webStyles.js";

let store;

beforeEach(() => {
  store = new Map();
  globalThis.window = {
    localStorage: {
      getItem: (key) => store.get(key) ?? null,
      setItem: (key, value) => store.set(key, String(value)),
    },
  };
});

test("se respeta el tema elegido y, si falta o no existe, se usa Expedición", () => {
  assert.equal(getStoredThemeId(), "expedition");
  store.set("reto-irk-theme", "jungle");
  assert.equal(getStoredThemeId(), "jungle");
  store.set("reto-irk-theme", "desconocido");
  assert.equal(getStoredThemeId(), "expedition");
});

test("se respeta el estilo elegido y, si falta o no existe, se usa Original", () => {
  assert.equal(getStoredStyleId(), "original");
  store.set("reto-irk-style", "tek");
  assert.equal(getStoredStyleId(), "tek");
  store.set("reto-irk-style", "desconocido");
  assert.equal(getStoredStyleId(), "original");
});

test("sin banner guardado cada jugador recibe uno inicial", () => {
  assert.equal(bannerOf({ id: 1, banner: null }), BANNERS[0]);
  assert.equal(bannerOf({ id: 8 }), BANNERS[1]);
});

test("el banner guardado conserva el dino y, si ya no existe, usa el del tema", () => {
  const dino = { id: 40, name: "Rex", image_url: null };
  assert.deepEqual(bannerOf({ id: 1, banner: { tone: "dunes", dino } }), { tone: "dunes", dino });
  assert.equal(bannerOf({ id: 1, banner: { tone: "dunes", dino: null } }), BANNERS[4]);
  assert.deepEqual(bannerPayload({ tone: "dunes", dino }), { tone: "dunes", dino_id: 40 });
  assert.deepEqual(bannerPayload(BANNERS[4]), { tone: "dunes", dino_id: null });
});

test("el banner se envía al crear, si ya había uno o si se eligió", () => {
  const stored = { id: 3, banner: { tone: "dunes", dino: null } };
  assert.equal(shouldSendBanner(null, null), true);
  assert.equal(shouldSendBanner(stored, null), true);
  assert.equal(shouldSendBanner({ id: 3, banner: null }, BANNERS[1]), true);
  assert.equal(shouldSendBanner({ id: 3, banner: null }, null), false);
});

test("volver a elegir el mismo tema y dino no cuenta como cambio", () => {
  const [initial] = BANNERS;
  const reaper = { ...initial.dino, id: 40 };
  assert.equal(looksSame({ tone: initial.tone, dino: reaper }, initial), true);
  assert.equal(looksSame({ tone: "forest", dino: reaper }, initial), false);
  assert.equal(looksSame({ tone: initial.tone, dino: { ...reaper, name: "Rex" } }, initial), false);
  assert.equal(looksSame({ tone: initial.tone, dino: { ...reaper, image_url: "/otra.webp" } }, initial), false);
});

test("al cambiar de tema se conserva el dino elegido y el inicial sigue al tema", () => {
  const dino = { id: 40, name: "Rex", image_url: null };
  assert.deepEqual(withTone({ tone: "dunes", dino }, "forest"), { tone: "forest", dino });
  assert.equal(withTone(BANNERS[0], "forest"), BANNERS[2]);
});
