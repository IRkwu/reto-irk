import { ApiError } from "./http.js";

const SESSION_SECONDS = 12 * 60 * 60;
const MAX_FAILURES = 5;
const WAIT_MS = 60 * 1000;
const FORGET_MS = 24 * 60 * 60 * 1000;
const SECRETS = ["ADMIN_USERNAME", "ADMIN_PASSWORD", "SESSION_KEY"];
export const EDITOR_PROTOCOL = "reto-irk";

const encoder = new TextEncoder();

function toBase64Url(bytes) {
  const binary = String.fromCharCode(...new Uint8Array(bytes));
  return btoa(binary).replaceAll("+", "-").replaceAll("/", "_").replaceAll("=", "");
}

function fromBase64Url(value) {
  const binary = atob(value.replaceAll("-", "+").replaceAll("_", "/"));
  return Uint8Array.from(binary, (char) => char.charCodeAt(0));
}

function encodeJson(value) {
  return toBase64Url(encoder.encode(JSON.stringify(value)));
}

function readKey(env) {
  const missing = SECRETS.filter((name) => !env[name]);
  if (missing.length) {
    throw new ApiError(500, `Falta configurar en la API: ${missing.join(", ")}`);
  }
  return crypto.subtle.importKey("raw", encoder.encode(env.SESSION_KEY), { name: "HMAC", hash: "SHA-256" }, false, [
    "sign",
    "verify",
  ]);
}

async function isSameText(key, given, expected) {
  const signature = await crypto.subtle.sign("HMAC", key, encoder.encode(expected));
  return crypto.subtle.verify("HMAC", key, signature, encoder.encode(given));
}

export async function createToken(env, moment = Date.now()) {
  const key = await readKey(env);
  const claims = { sub: env.ADMIN_USERNAME, exp: Math.floor(moment / 1000) + SESSION_SECONDS };
  const content = `${encodeJson({ alg: "HS256", typ: "JWT" })}.${encodeJson(claims)}`;
  return `${content}.${toBase64Url(await crypto.subtle.sign("HMAC", key, encoder.encode(content)))}`;
}

async function readClaims(token, key) {
  const [header, claims, signature] = token.split(".");
  try {
    const isSigned = await crypto.subtle.verify(
      "HMAC",
      key,
      fromBase64Url(signature),
      encoder.encode(`${header}.${claims}`)
    );
    return isSigned ? JSON.parse(new TextDecoder().decode(fromBase64Url(claims))) : null;
  } catch {
    return null;
  }
}

async function requireToken(token, env) {
  const key = await readKey(env);
  const claims = token ? await readClaims(token, key) : null;
  if (!claims || claims.exp * 1000 <= Date.now() || claims.sub !== env.ADMIN_USERNAME) {
    throw new ApiError(401, "Token invalido o expirado");
  }
  return claims.sub;
}

export function requireSession(request, env) {
  const [, token] = request.headers.get("Authorization")?.match(/^Bearer (.+)$/i) ?? [];
  return requireToken(token, env);
}

export function requireEditor(request, env) {
  const [protocol, token] = (request.headers.get("Sec-WebSocket-Protocol") ?? "").split(",").map((item) => item.trim());
  return requireToken(protocol === EDITOR_PROTOCOL ? token : null, env);
}

function saveFailure(db, address, failures, moment) {
  return db.batch([
    db.prepare("DELETE FROM login_attempts WHERE last_failure < ?").bind(moment - FORGET_MS),
    db
      .prepare(
        `INSERT INTO login_attempts (address, failures, last_failure) VALUES (?, ?, ?)
        ON CONFLICT (address) DO UPDATE SET failures = excluded.failures, last_failure = excluded.last_failure`
      )
      .bind(address, failures, moment),
  ]);
}

export async function login({ db, env, request }) {
  const key = await readKey(env);
  const address = request.headers.get("CF-Connecting-IP") ?? "local";
  const moment = Date.now();
  const attempts = await db.prepare("SELECT * FROM login_attempts WHERE address = ?").bind(address).first();
  const isLimitReached = attempts?.failures >= MAX_FAILURES;

  if (isLimitReached && moment - attempts.last_failure < WAIT_MS) {
    throw new ApiError(429, "Demasiados intentos. Espera un minuto y vuelve a probar");
  }

  const form = new URLSearchParams(await request.text());
  const matches = await Promise.all([
    isSameText(key, form.get("username") ?? "", env.ADMIN_USERNAME),
    isSameText(key, form.get("password") ?? "", env.ADMIN_PASSWORD),
  ]);

  if (!matches.every(Boolean)) {
    await saveFailure(db, address, isLimitReached || !attempts ? 1 : attempts.failures + 1, moment);
    throw new ApiError(401, "Credenciales invalidas");
  }

  if (attempts) {
    await db.prepare("DELETE FROM login_attempts WHERE address = ?").bind(address).run();
  }
  return { access_token: await createToken(env), token_type: "bearer" };
}

export function readMe({ username }) {
  return { username };
}
