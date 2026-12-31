import assert from "node:assert/strict";
import { test } from "node:test";
import { dictionaries } from "../src/i18n/dictionaries.js";
import { themePresets } from "../src/utils/themes.js";
import { webStyles } from "../src/utils/webStyles.js";

function keysOf(source, prefix = "") {
  return Object.entries(source).flatMap(([key, value]) =>
    typeof value === "object" ? keysOf(value, `${prefix}${key}.`) : `${prefix}${key}`
  );
}

test("español e inglés tienen los mismos textos", () => {
  assert.deepEqual(keysOf(dictionaries.en).sort(), keysOf(dictionaries.es).sort());
});

test("cada tema tiene nombre en los dos idiomas", () => {
  const ids = themePresets.map(({ id }) => id).sort();
  assert.deepEqual(Object.keys(dictionaries.es.settings.themes).sort(), ids);
  assert.deepEqual(Object.keys(dictionaries.en.settings.themes).sort(), ids);
});

test("cada estilo tiene nombre en los dos idiomas", () => {
  const ids = webStyles.map(({ id }) => id).sort();
  assert.deepEqual(Object.keys(dictionaries.es.settings.styles).sort(), ids);
  assert.deepEqual(Object.keys(dictionaries.en.settings.styles).sort(), ids);
});
