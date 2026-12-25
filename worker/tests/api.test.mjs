import assert from "node:assert/strict";
import { test } from "node:test";
import { receive } from "../src/api.js";
import { createApp } from "./fakeCloudflare.mjs";

test("un cuerpo de más de 65.536 bytes se rechaza sin llegar a Live", async (context) => {
  const { env, login } = createApp();
  const live = context.mock.method(env.LIVE, "get");
  const empty = new URLSearchParams({ username: "", password: "" }).toString().length;
  const attempt = (size) => login("x".repeat(size - empty), "");

  assert.equal((await attempt(65536)).status, 401);
  assert.equal(live.mock.callCount(), 1);
  assert.deepEqual(await attempt(65537), { status: 413, body: { detail: "Los datos enviados son demasiado grandes" } });
  assert.equal(live.mock.callCount(), 1);
});

test("una ruta fuera de /api/ no existe", async () => {
  const { env } = createApp();
  const response = await receive(new Request("https://reto.test/xyz/auth/me"), env);
  assert.equal(response.status, 404);
  assert.deepEqual(await response.json(), { detail: "Ruta no encontrada" });
});
