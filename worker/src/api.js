import * as assignments from "./assignments.js";
import { dinos, linkDino, maps, unlinkDino } from "./catalog.js";
import * as challenges from "./challenges.js";
import { reopenChallenge } from "./endings.js";
import * as gameplay from "./gameplay.js";
import { listHistory } from "./history.js";
import { ApiError, toErrorResponse } from "./http.js";
import * as layouts from "./layouts.js";
import { getOverlay } from "./overlay.js";
import * as players from "./players.js";
import * as roster from "./roster.js";
import { closeRoulette, openRoulette, rollRoulette } from "./roulette.js";
import { login, readMe, requireEditor, requireSession } from "./session.js";
import { findRoom } from "./sockets.js";
import * as zones from "./zones.js";

const PREFIX = "/api";
const MAX_BODY_BYTES = 65536;
const CREATED = { status: 201 };
const PUBLIC = { isPublic: true };

function route(method, path, handle, { status = 200, isPublic = false } = {}) {
  const pattern = new RegExp(`^${path.replaceAll(":id", "(\\d+)")}$`);
  return { method, pattern, handle, status, isPublic };
}

function itemRoutes(path, item) {
  return [
    route("GET", path, item.list),
    route("POST", path, item.create, CREATED),
    route("GET", `${path}/:id`, item.get),
    route("PATCH", `${path}/:id`, item.update),
    route("DELETE", `${path}/:id`, item.remove),
    route("PATCH", `${path}/:id/activate`, item.activate),
    route("PATCH", `${path}/:id/deactivate`, item.deactivate),
  ];
}

const ROUTES = [
  route("POST", "/auth/token", login, PUBLIC),
  route("GET", "/auth/me", readMe),

  route("GET", "/public/challenges/:id/overlay", getOverlay, PUBLIC),
  route("GET", "/public/overlay-layouts/:id", layouts.getPublicLayout, PUBLIC),

  ...itemRoutes("/dinos", dinos),
  ...itemRoutes("/maps", maps),
  ...itemRoutes("/players", {
    list: players.listPlayers,
    create: players.createPlayer,
    get: players.getPlayer,
    update: players.updatePlayer,
    remove: players.removePlayer,
    activate: players.activatePlayer,
    deactivate: players.deactivatePlayer,
  }),

  route("POST", "/maps/:id/dinos/:id", linkDino, CREATED),
  route("DELETE", "/maps/:id/dinos/:id", unlinkDino),
  route("GET", "/maps/:id/spawn-zones", zones.listZones),
  route("POST", "/maps/:id/spawn-zones", zones.createZone, CREATED),
  route("PATCH", "/maps/:id/spawn-zones/:id", zones.updateZone),
  route("DELETE", "/maps/:id/spawn-zones/:id", zones.removeZone),

  route("GET", "/challenges", challenges.listChallenges),
  route("POST", "/challenges", challenges.createChallenge, CREATED),
  route("GET", "/challenges/history", listHistory),
  route("GET", "/challenges/:id", challenges.getChallenge),
  route("PATCH", "/challenges/:id", challenges.updateChallenge),
  route("DELETE", "/challenges/:id", challenges.removeChallenge),
  route("POST", "/challenges/:id/start", challenges.startChallenge),
  route("POST", "/challenges/:id/cancel", challenges.cancelChallenge),
  route("POST", "/challenges/:id/reopen", reopenChallenge),

  route("GET", "/challenges/:id/players", roster.listParticipants),
  route("POST", "/challenges/:id/players", roster.createParticipant, CREATED),
  route("PATCH", "/challenges/:id/players/:id", roster.updateParticipant),
  route("PATCH", "/challenges/:id/players/:id/active", roster.activateParticipant),
  route("DELETE", "/challenges/:id/players/:id", roster.removeParticipant),

  route("GET", "/challenges/:id/assignments", assignments.listAssignments),
  route("POST", "/challenges/:id/assignments", assignments.createAssignment, CREATED),
  route("POST", "/challenges/:id/assignments/from-roulette", assignments.assignFromRoulette, CREATED),
  route("PATCH", "/challenges/:id/assignments/:id", assignments.updateAssignment),
  route("DELETE", "/challenges/:id/assignments/:id", assignments.removeAssignment),
  route("POST", "/challenges/:id/assignments/:id/tame", assignments.tameAssignment),
  route("POST", "/challenges/:id/assignments/:id/untame", assignments.untameAssignment),

  route("POST", "/challenges/:id/roulette/open", openRoulette),
  route("POST", "/challenges/:id/roulette/roll", rollRoulette),
  route("POST", "/challenges/:id/roulette/close", closeRoulette),
  route("POST", "/challenges/:id/lives/increase", gameplay.increaseLives),
  route("POST", "/challenges/:id/lives/decrease", gameplay.decreaseLives),
  route("GET", "/challenges/:id/events", gameplay.listEvents),

  route("GET", "/overlay-layouts", layouts.listLayouts),
  route("PUT", "/overlay-layouts/:id", layouts.saveLayout),
];

export function readPath(request) {
  const { pathname } = new URL(request.url);
  if (!pathname.startsWith(`${PREFIX}/`)) {
    throw new ApiError(404, "Ruta no encontrada");
  }
  return pathname.slice(PREFIX.length);
}

function findRoute(request) {
  const path = readPath(request);
  const matches = ROUTES.filter(({ pattern }) => pattern.test(path));
  if (!matches.length) {
    throw new ApiError(404, "Ruta no encontrada");
  }
  const found = matches.find(({ method }) => method === request.method);
  if (!found) {
    throw new ApiError(405, "Método no permitido");
  }
  return { ...found, params: path.match(found.pattern).slice(1).map(Number) };
}

export async function runRoute(request, { env, live, username }) {
  try {
    const { handle, status, params } = findRoute(request);
    const query = new URL(request.url).searchParams;
    const body = await handle({ db: env.DB, env, live, username, request, query, params });
    return body === undefined ? new Response(null, { status: 204 }) : Response.json(body, { status });
  } catch (error) {
    return toErrorResponse(error);
  }
}

function sendToLive(request, env) {
  return env.LIVE.get(env.LIVE.idFromName("main"), { locationHint: "enam" }).fetch(request);
}

async function readLimitedBody(stream) {
  const reader = stream.getReader();
  const chunks = [];
  let size = 0;
  for (let part = await reader.read(); !part.done; part = await reader.read()) {
    size += part.value.byteLength;
    if (size > MAX_BODY_BYTES) {
      await reader.cancel();
      throw new ApiError(413, "Los datos enviados son demasiado grandes");
    }
    chunks.push(part.value);
  }
  return new Blob(chunks).arrayBuffer();
}

async function bufferBody(request) {
  if (!request.body) {
    return request;
  }
  const { url, method, headers } = request;
  return new Request(url, { method, headers, body: await readLimitedBody(request.body) });
}

async function joinRoom(request, env, { isPrivate }) {
  if (request.headers.get("Upgrade")?.toLowerCase() !== "websocket") {
    throw new ApiError(426, "Esta ruta es solo para conexiones en vivo");
  }
  if (isPrivate) {
    await requireEditor(request, env);
  }
  return sendToLive(request, env);
}

export async function receive(request, env) {
  try {
    const room = findRoom(readPath(request));
    if (room) {
      return await joinRoom(request, env, room);
    }
    const { isPublic } = findRoute(request);
    const username = isPublic ? null : await requireSession(request, env);
    if (request.method === "GET") {
      return await runRoute(request, { env, username });
    }
    return await sendToLive(await bufferBody(request), env);
  } catch (error) {
    return toErrorResponse(error);
  }
}
