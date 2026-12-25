import assert from "node:assert/strict";
import { test } from "node:test";
import { createToken, requireEditor } from "../src/session.js";
import { createApp } from "./fakeCloudflare.mjs";

const HOURS = 60 * 60 * 1000;

test("todo pide sesión salvo el inicio de sesión y los overlays", async () => {
  const { call, open } = createApp();
  for (const [method, path] of [
    ["GET", "/auth/me"],
    ["GET", "/challenges/1/assignments"],
    ["GET", "/overlay-layouts"],
    ["POST", "/players"],
    ["DELETE", "/maps/1"],
  ]) {
    assert.equal((await call(method, path)).status, 401, path);
  }
  assert.equal((await call("GET", "/public/challenges/1/overlay")).status, 404);
  await open();
  assert.deepEqual((await call("GET", "/auth/me")).body, { username: "prueba" });
});

test("una sesión vencida, alterada o de otra llave no sirve", async () => {
  const { call, env, useToken } = createApp();
  const token = await createToken(env);
  const [header, , signature] = token.split(".");
  const claims = btoa(JSON.stringify({ sub: "prueba", exp: 9999999999 })).replaceAll("=", "");
  for (const wrong of [
    await createToken(env, Date.now() - 12 * HOURS),
    await createToken({ ...env, SESSION_KEY: "otra" }),
    `${header}.${claims}.${signature}`,
    "nada",
  ]) {
    useToken(wrong);
    assert.equal((await call("GET", "/players")).status, 401);
  }
  useToken(await createToken(env, Date.now() - 11 * HOURS));
  assert.equal((await call("GET", "/players")).status, 200);
});

test("sin contraseña o llave configuradas nadie entra", async () => {
  const { env, login } = createApp();
  delete env.ADMIN_PASSWORD;
  assert.equal((await login("prueba", "")).status, 500);
});

test("cinco fallos seguidos hacen esperar un minuto solo a esa conexión", async (context) => {
  context.mock.timers.enable({ apis: ["Date"], now: Date.parse("2026-12-24T12:00:00Z") });
  const { env, login } = createApp();
  const from = (address) => ({ "CF-Connecting-IP": address });
  const right = [env.ADMIN_USERNAME, env.ADMIN_PASSWORD];

  for (let attempt = 0; attempt < 4; attempt += 1) {
    assert.equal((await login("prueba", "mala", from("1.1.1.1"))).status, 401);
  }
  assert.equal((await login(...right, from("1.1.1.1"))).status, 200);

  for (let attempt = 0; attempt < 5; attempt += 1) {
    assert.equal((await login("prueba", "mala", from("1.1.1.1"))).status, 401);
  }
  assert.equal((await login(...right, from("1.1.1.1"))).status, 429);
  assert.equal((await login(...right, from("2.2.2.2"))).status, 200);
  context.mock.timers.tick(60 * 1000);
  assert.equal((await login(...right, from("1.1.1.1"))).status, 200);
});

test("el canal de edición exige la sesión en el protocolo", async () => {
  const { env } = createApp();
  const ask = (protocol) =>
    requireEditor(new Request("https://reto.test", { headers: { "Sec-WebSocket-Protocol": protocol } }), env);
  assert.equal(await ask(`reto-irk, ${await createToken(env)}`), "prueba");
  await assert.rejects(ask("reto-irk"), { status: 401 });
  await assert.rejects(ask(`otro, ${await createToken(env)}`), { status: 401 });
});
