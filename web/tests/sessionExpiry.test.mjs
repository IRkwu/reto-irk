import assert from "node:assert/strict";
import { test } from "node:test";
import { apiRequest, TOKEN_STORAGE_KEY } from "../src/services/apiClient.js";

function replaceGlobal(t, name, value) {
  const original = Object.getOwnPropertyDescriptor(globalThis, name);
  Object.defineProperty(globalThis, name, { configurable: true, writable: true, value });
  t.after(() => {
    if (original) {
      Object.defineProperty(globalThis, name, original);
    } else {
      delete globalThis[name];
    }
  });
}

function sessionCase(t, { status = 401, token = "sesion-de-prueba", whileWaiting } = {}) {
  const stored = new Map(token ? [[TOKEN_STORAGE_KEY, token]] : []);
  const page = Object.assign(new EventTarget(), { location: { origin: "http://localhost" } });
  const events = [];
  page.addEventListener("reto-irk:session-expired", (event) => events.push(event.type));
  replaceGlobal(t, "window", page);
  replaceGlobal(t, "localStorage", { getItem: (key) => stored.get(key) ?? null });
  replaceGlobal(t, "fetch", async () => {
    whileWaiting?.(stored);
    return Response.json({ detail: "Fallo de prueba" }, { status });
  });
  return events;
}

test("un 401 con sesión avisa una vez y rechaza la petición", async (t) => {
  const events = sessionCase(t);
  await assert.rejects(apiRequest("/auth/me"), { status: 401 });
  assert.deepEqual(events, ["reto-irk:session-expired"]);
});

test("un 401 avisa si la sesión ya se había cerrado en otra pestaña", async (t) => {
  const events = sessionCase(t, { token: null });
  await assert.rejects(apiRequest("/auth/me"), { status: 401 });
  assert.deepEqual(events, ["reto-irk:session-expired"]);
});

test("un 401 de una petición sin sesión no avisa", async (t) => {
  const events = sessionCase(t);
  await assert.rejects(apiRequest("/auth/token", { method: "POST", skipAuth: true }), { status: 401 });
  assert.deepEqual(events, []);
});

test("un 401 de una sesión que ya cambió no avisa", async (t) => {
  const events = sessionCase(t, {
    whileWaiting: (stored) => stored.set(TOKEN_STORAGE_KEY, "sesion-nueva"),
  });
  await assert.rejects(apiRequest("/auth/me"), { status: 401 });
  assert.deepEqual(events, []);
});

test("otro fallo no avisa de sesión vencida", async (t) => {
  const events = sessionCase(t, { status: 500 });
  await assert.rejects(apiRequest("/auth/me"), { status: 500 });
  assert.deepEqual(events, []);
});
