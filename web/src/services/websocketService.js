import { getStoredToken } from "./authService";
import { createLiveSocket } from "./liveSocket.js";

const EDITOR_PROTOCOL = "reto-irk";

function readEditorProtocols() {
  return [EDITOR_PROTOCOL, getStoredToken()].filter(Boolean);
}

export function openSocket(path, { isPrivate = false, ...handlers }) {
  const origin = window.location.origin.replace(/^http/, "ws");
  return createLiveSocket(`${origin}/api${path}`, {
    ...handlers,
    protocols: isPrivate ? readEditorProtocols : undefined,
  });
}
