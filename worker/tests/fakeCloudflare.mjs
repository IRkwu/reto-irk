import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { receive, runRoute } from "../src/api.js";
import { LiveSockets } from "../src/sockets.js";
import { createTurns } from "../src/turns.js";

const SCHEMA = readFileSync(new URL("../schema.sql", import.meta.url), "utf8");

function toStored(value) {
  if (value === undefined) {
    throw new TypeError("D1 no acepta undefined");
  }
  return typeof value === "boolean" ? Number(value) : value;
}

class Statement {
  constructor(sqlite, sql, values = []) {
    Object.assign(this, { sqlite, sql, values });
  }

  bind(...values) {
    return new Statement(this.sqlite, this.sql, values.map(toStored));
  }

  async all() {
    return { results: this.sqlite.prepare(this.sql).all(...this.values).map((row) => ({ ...row })) };
  }

  async first() {
    return (await this.all()).results[0] ?? null;
  }

  run() {
    return this.all();
  }
}

export function createDatabase() {
  const sqlite = new DatabaseSync(":memory:", { limits: { likePatternLength: 50 } });
  sqlite.exec(SCHEMA);
  return {
    sqlite,
    prepare: (sql) => new Statement(sqlite, sql),
    async batch(statements) {
      sqlite.exec("BEGIN");
      try {
        const results = [];
        for (const statement of statements) {
          results.push(await statement.all());
        }
        sqlite.exec("COMMIT");
        return results;
      } catch (error) {
        sqlite.exec("ROLLBACK");
        throw error;
      }
    },
  };
}

export class FakeSocket {
  readyState = 1;
  received = [];

  send(content) {
    this.received.push(JSON.parse(content));
  }
}

export function createSocketState() {
  const rooms = new Map();
  return {
    acceptWebSocket: (socket, tags) => rooms.set(socket, tags),
    getTags: (socket) => rooms.get(socket),
    getWebSockets: (tag) => [...rooms.keys()].filter((socket) => !tag || rooms.get(socket).includes(tag)),
  };
}

export function createApp() {
  const sockets = new LiveSockets(createSocketState());
  const env = {
    DB: createDatabase(),
    ADMIN_USERNAME: "prueba",
    ADMIN_PASSWORD: "clave de prueba",
    SESSION_KEY: "llave de prueba",
  };
  const takeTurn = createTurns();
  env.LIVE = {
    idFromName: (name) => name,
    get: () => ({ fetch: (request) => takeTurn(() => runRoute(request, { env, live: sockets })) }),
  };

  let token = null;
  async function call(method, path, body, headers = {}) {
    const isForm = body instanceof URLSearchParams;
    const response = await receive(
      new Request(`https://reto.test/api${path}`, {
        method,
        headers: { ...(token && { Authorization: `Bearer ${token}` }), ...headers },
        body: body === undefined || isForm ? body : JSON.stringify(body),
      }),
      env
    );
    return { status: response.status, body: response.status === 204 ? null : await response.json() };
  }

  const login = (username, password, headers) =>
    call("POST", "/auth/token", new URLSearchParams({ username, password }), headers);

  async function open() {
    const { body } = await login(env.ADMIN_USERNAME, env.ADMIN_PASSWORD);
    token = body.access_token;
  }

  return { call, env, login, open, sockets, useToken: (value) => (token = value) };
}

export async function createGame({ dinosPerPlayer = 2, players = 1 } = {}) {
  const app = createApp();
  await app.open();
  const post = async (path, body) => (await app.call("POST", path, body)).body;
  const map = await post("/maps", { name: "Mapa SDD" });
  const challenge = await post("/challenges", { name: "Prueba SDD", map_id: map.id, player_count: players });
  const participants = [];
  const assignments = [];
  for (let position = 1; position <= players; position += 1) {
    const player = await post("/players", { name: `Jugador ${position}` });
    const participant = await post(`/challenges/${challenge.id}/players`, { player_id: player.id, position });
    participants.push(participant);
    for (let index = 1; index <= dinosPerPlayer; index += 1) {
      const dino = await post("/dinos", { name: `Dino ${position}-${index}` });
      await post(`/maps/${map.id}/dinos/${dino.id}`);
      assignments.push(
        await post(`/challenges/${challenge.id}/assignments`, { player_id: participant.id, dino_id: dino.id })
      );
    }
  }
  return { ...app, map, challenge, participants, assignments, path: `/challenges/${challenge.id}` };
}
