import assert from "node:assert/strict";
import test from "node:test";
import { createLiveReload } from "../src/utils/liveReload.js";

function reloadCase() {
  const waiting = new Map();
  const delays = [];
  let loads = 0;
  let lastTimer = 0;
  const live = createLiveReload(
    () => {
      loads += 1;
      return `carga ${loads}`;
    },
    {
      setTimer: (callback, delay) => {
        lastTimer += 1;
        waiting.set(lastTimer, callback);
        delays.push(delay);
        return lastTimer;
      },
      clearTimer: (id) => waiting.delete(id),
    }
  );
  const passTime = () => {
    const due = [...waiting.values()];
    waiting.clear();
    due.forEach((callback) => callback());
  };
  return { live, delays, passTime, countLoads: () => loads };
}

test("varios avisos seguidos recargan una sola vez, a los 250 ms", () => {
  const { live, delays, passTime, countLoads } = reloadCase();
  live.reloadSoon();
  live.reloadSoon();
  assert.equal(countLoads(), 0);
  passTime();
  assert.equal(countLoads(), 1);
  assert.deepEqual(delays, [250, 250]);
});

test("la recarga propia reemplaza a la que esperaba por el aviso", () => {
  const { live, passTime, countLoads } = reloadCase();
  live.reloadSoon();
  assert.equal(live.reload(), "carga 1");
  passTime();
  assert.equal(countLoads(), 1);
});

test("un aviso posterior a la recarga propia vuelve a recargar", () => {
  const { live, passTime, countLoads } = reloadCase();
  live.reload();
  live.reloadSoon();
  passTime();
  assert.equal(countLoads(), 2);
});

test("al salir de la página se descarta la recarga en espera", () => {
  const { live, passTime, countLoads } = reloadCase();
  live.reloadSoon();
  live.cancel();
  passTime();
  assert.equal(countLoads(), 0);
});
