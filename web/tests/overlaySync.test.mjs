import assert from "node:assert/strict";
import { test } from "node:test";
import { createLiveSocket } from "../src/services/liveSocket.js";
import { createSaveQueue } from "../src/utils/saveQueue.js";

const settle = () => new Promise((resolve) => setImmediate(resolve));

function queueCase() {
  const sent = [];
  const log = [];
  const timers = [];
  const queue = createSaveQueue({
    send: (key, value) => new Promise((resolve, reject) => sent.push({ key, value, resolve, reject })),
    onSaved: (key, result) => log.push(["saved", key, result]),
    onFail: () => log.push(["fail"]),
    onRecover: () => log.push(["recover"]),
    setTimer: (callback) => timers.push(callback),
  });
  const tick = async () => {
    await settle();
    timers.splice(0).forEach((callback) => callback());
  };
  return { queue, sent, log, tick };
}

test("guarda de a uno y se queda con lo último de cada jugador", async () => {
  const { queue, sent, log, tick } = queueCase();
  queue.push(7, "a");
  queue.push(7, "b");
  queue.push(7, "c");
  queue.push(8, "x");
  assert.deepEqual(sent.map(({ key, value }) => [key, value]), [[7, "a"]]);
  assert.equal(queue.has(7), true);
  sent[0].resolve("ok");
  await tick();
  assert.deepEqual(sent.map(({ key, value }) => [key, value]), [[7, "a"], [7, "c"]]);
  sent[1].resolve("ok");
  await tick();
  sent[2].resolve("ok");
  await tick();
  assert.deepEqual([sent[2].key, sent[2].value, sent.length, queue.has(7), queue.has(8)], [8, "x", 3, false, false]);
  assert.equal(log.length, 3);
});

test("un fallo conserva el cambio y se envía al reintentar", async () => {
  const { queue, sent, log, tick } = queueCase();
  queue.push(7, "a");
  sent[0].reject(new Error("red"));
  await tick();
  assert.deepEqual([sent.length, queue.has(7), log], [1, true, [["fail"]]]);
  queue.retry();
  assert.equal(sent[1].value, "a");
  sent[1].resolve("ok");
  await tick();
  assert.deepEqual(log, [["fail"], ["recover"], ["saved", 7, "ok"]]);
});

test("un fallo no pisa un cambio más nuevo", async () => {
  const { queue, sent, tick } = queueCase();
  queue.push(7, "a");
  queue.push(7, "b");
  sent[0].reject(new Error("red"));
  await tick();
  queue.retry();
  assert.equal(sent[1].value, "b");
});

test("al cerrar la página se envía lo que falta", () => {
  const { queue } = queueCase();
  const rest = [];
  queue.push(7, "a");
  queue.push(7, "b");
  queue.flush((key, value) => rest.push([key, value]));
  assert.deepEqual(rest, [[7, "b"]]);
});

function socketCase() {
  const sockets = [];
  const timers = [];
  const repeats = [];
  const log = [];
  class Socket {
    static CONNECTING = 0;
    readyState = 0;
    sent = [];
    constructor(url, protocols) {
      this.url = url;
      this.protocols = protocols;
      sockets.push(this);
    }
    send(data) {
      this.sent.push(data);
    }
    open() {
      this.readyState = 1;
      this.onopen();
    }
    close() {
      this.readyState = 3;
      log.push("closed");
      this.onclose();
    }
  }
  const live = createLiveSocket(
    "ws://x",
    {
      onOpen: ({ again }) => log.push(again ? "again" : "open"),
      onClose: () => log.push("lost"),
      onMessage: (message) => log.push(message.type),
      protocols: () => ["reto-irk", "token"],
    },
    {
      Socket,
      setTimer: (callback, delay) => timers.push({ callback, delay }),
      clearTimer: () => timers.splice(0),
      setRepeat: (callback, delay) => {
        const repeat = { callback, delay };
        repeats.push(repeat);
        return repeat;
      },
      clearRepeat: (repeat) => repeats.splice(repeats.indexOf(repeat), 1),
    }
  );
  return { live, sockets, timers, repeats, log };
}

test("se reconecta solo, espera cada vez más y avisa al volver", () => {
  const { sockets, timers, log } = socketCase();
  sockets[0].open();
  sockets[0].onmessage({ data: '{"type":"layout"}' });
  const delays = [];
  for (let attempt = 0; attempt < 6; attempt += 1) {
    sockets.at(-1).onclose();
    const { callback, delay } = timers.pop();
    delays.push(delay);
    callback();
  }
  assert.deepEqual(delays, [1000, 2000, 4000, 8000, 15000, 15000]);
  sockets.at(-1).open();
  assert.deepEqual([log[0], log[1], log.at(-1)], ["open", "layout", "again"]);
  sockets.at(-1).onclose();
  assert.equal(timers.pop().delay, 1000);
});

test("cerrarlo a propósito no reconecta, tampoco a medio conectar", () => {
  const opened = socketCase();
  opened.sockets[0].open();
  opened.live.close();
  assert.deepEqual([opened.sockets.length, opened.timers.length, opened.log], [1, 0, ["open", "closed"]]);

  const connecting = socketCase();
  connecting.live.close();
  connecting.sockets[0].open();
  assert.deepEqual([connecting.timers.length, connecting.log], [0, ["closed"]]);

  const waiting = socketCase();
  waiting.sockets[0].onclose();
  waiting.live.close();
  assert.equal(waiting.timers.length, 0);
});

test("mantiene viva la conexión y no confunde la respuesta con un aviso", () => {
  const { live, sockets, repeats, log } = socketCase();
  assert.deepEqual(sockets[0].protocols, ["reto-irk", "token"]);
  assert.equal(repeats.length, 0);
  sockets[0].open();
  assert.equal(repeats[0].delay, 30000);
  repeats[0].callback();
  sockets[0].onmessage({ data: "pong" });
  assert.deepEqual([sockets[0].sent, log], [["ping"], ["open"]]);
  sockets[0].onclose();
  assert.equal(repeats.length, 0);
  live.close();
});
