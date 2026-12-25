import assert from "node:assert/strict";
import { test } from "node:test";
import { createTurns } from "../src/turns.js";

test("las tareas corren de a una, en orden, y un fallo no detiene las siguientes", async () => {
  const takeTurn = createTurns();
  const steps = [];
  const task = (name, delay, hasFailed) => async () => {
    steps.push(`${name} entra`);
    await new Promise((resolve) => setTimeout(resolve, delay));
    steps.push(`${name} sale`);
    if (hasFailed) {
      throw new Error(name);
    }
    return name;
  };
  const results = await Promise.allSettled([
    takeTurn(task("a", 20)),
    takeTurn(task("b", 10, true)),
    takeTurn(task("c", 0)),
  ]);
  assert.deepEqual(steps, ["a entra", "a sale", "b entra", "b sale", "c entra", "c sale"]);
  assert.deepEqual(
    results.map(({ value, reason }) => value ?? reason.message),
    ["a", "b", "c"]
  );
});
