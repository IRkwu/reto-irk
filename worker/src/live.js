import { DurableObject } from "cloudflare:workers";
import { readPath, runRoute } from "./api.js";
import { EDITOR_PROTOCOL } from "./session.js";
import { findRoom, LiveSockets } from "./sockets.js";
import { createTurns } from "./turns.js";

export class Live extends DurableObject {
  #takeTurn = createTurns();

  constructor(state, env) {
    super(state, env);
    this.sockets = new LiveSockets(state);
    state.setWebSocketAutoResponse(new WebSocketRequestResponsePair("ping", "pong"));
  }

  async fetch(request) {
    const room = findRoom(readPath(request));
    return room ? this.#join(room) : this.#takeTurn(() => runRoute(request, { env: this.env, live: this.sockets }));
  }

  webSocketClose(socket) {
    this.sockets.leave(socket);
  }

  webSocketError(socket) {
    this.sockets.leave(socket);
  }

  #join(room) {
    const { 0: client, 1: server } = new WebSocketPair();
    this.sockets.join(room.name, server);
    const headers = room.isPrivate ? { "Sec-WebSocket-Protocol": EDITOR_PROTOCOL } : {};
    return new Response(null, { status: 101, webSocket: client, headers });
  }
}
