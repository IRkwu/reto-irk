import assert from "node:assert/strict";
import { test } from "node:test";
import { dictionaries } from "../src/i18n/dictionaries.js";

function keysOf(source, prefix = "") {
  return Object.entries(source).flatMap(([key, value]) =>
    typeof value === "object" ? keysOf(value, `${prefix}${key}.`) : `${prefix}${key}`
  );
}

test("español e inglés tienen los mismos textos", () => {
  assert.deepEqual(keysOf(dictionaries.en).sort(), keysOf(dictionaries.es).sort());
});
