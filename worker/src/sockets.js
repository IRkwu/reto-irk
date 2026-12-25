const EDITORS = "editors";
const OVERLAY = "overlay:";
const CHALLENGE = "challenge:";
const OPEN = 1;

const ROOMS = [
  { pattern: /^\/ws\/challenges\/(\d+)$/, room: CHALLENGE },
  { pattern: /^\/ws\/overlay-layouts\/(\d+)$/, room: OVERLAY },
  { pattern: /^\/ws\/overlay-layouts$/, room: EDITORS, isPrivate: true },
];

export function findRoom(path) {
  for (const { pattern, room, isPrivate = false } of ROOMS) {
    const match = path.match(pattern);
    if (match) {
      return { name: `${room}${match[1] ? Number(match[1]) : ""}`, isPrivate };
    }
  }
  return null;
}

function send(socket, message) {
  try {
    socket.send(JSON.stringify(message));
    return true;
  } catch {
    return false;
  }
}

export class LiveSockets {
  constructor(state) {
    this.state = state;
  }

  join(room, socket) {
    this.state.acceptWebSocket(socket, [room]);
    if (room.startsWith(CHALLENGE)) {
      send(socket, { type: "connected", challenge_id: Number(room.slice(CHALLENGE.length)) });
    }
    if (room === EDITORS) {
      send(socket, this.presence());
    }
    if (room.startsWith(OVERLAY)) {
      this.broadcast(EDITORS, this.presence());
    }
  }

  leave(socket) {
    if (this.state.getTags(socket).some((room) => room.startsWith(OVERLAY))) {
      this.broadcast(EDITORS, this.presence(socket));
    }
  }

  notifyChallenge(challengeId, type, details = {}) {
    this.broadcast(`${CHALLENGE}${challengeId}`, { type, challenge_id: challengeId, ...details });
  }

  sendLayout(saved, source) {
    const message = { type: "layout", ...saved };
    this.broadcast(`${OVERLAY}${saved.player_id}`, message);
    this.broadcast(EDITORS, { ...message, source });
  }

  sendTest(playerId, kind) {
    return this.broadcast(`${OVERLAY}${playerId}`, { type: "test", kind }) > 0;
  }

  broadcast(room, message) {
    return this.openSockets(room).filter((socket) => send(socket, message)).length;
  }

  openSockets(room) {
    return this.state.getWebSockets(room).filter((socket) => socket.readyState === OPEN);
  }

  presence(leaving = null) {
    const players = this.openSockets()
      .filter((socket) => socket !== leaving)
      .flatMap((socket) => this.state.getTags(socket))
      .filter((room) => room.startsWith(OVERLAY))
      .map((room) => Number(room.slice(OVERLAY.length)));
    return { type: "presence", connected: [...new Set(players)].sort((a, b) => a - b) };
  }
}
