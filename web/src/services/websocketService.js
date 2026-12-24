import { createLiveSocket } from "./liveSocket.js";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL;
const WS_BASE_URL =
  import.meta.env.VITE_WS_URL ||
  API_BASE_URL?.replace(/^http/i, (protocol) =>
    protocol.toLowerCase() === "https" ? "wss" : "ws"
  );

export function openSocket(path, handlers) {
  if (!WS_BASE_URL) {
    return { close: () => {} };
  }
  return createLiveSocket(`${WS_BASE_URL}${path}`, handlers);
}
