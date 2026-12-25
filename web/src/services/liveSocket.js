const FIRST_DELAY = 1000;
const LONGEST_DELAY = 15000;
const PING_MS = 30000;

function parse(data) {
  try {
    return JSON.parse(data);
  } catch {
    return { type: "message", raw: data };
  }
}

export function createLiveSocket(url, handlers = {}, environment = {}) {
  const {
    Socket = globalThis.WebSocket,
    setTimer = (callback, delay) => setTimeout(callback, delay),
    clearTimer = (id) => clearTimeout(id),
    setRepeat = (callback, delay) => setInterval(callback, delay),
    clearRepeat = (id) => clearInterval(id),
  } = environment;
  let socket = null;
  let timer = null;
  let pings = null;
  let attempts = 0;
  let closed = false;
  let openedBefore = false;

  function stopPings() {
    if (pings !== null) {
      clearRepeat(pings);
      pings = null;
    }
  }

  function connect() {
    timer = null;
    const current = new Socket(url, handlers.protocols?.());
    socket = current;

    current.onopen = () => {
      if (closed) {
        current.close();
        return;
      }
      attempts = 0;
      pings = setRepeat(() => current.send("ping"), PING_MS);
      handlers.onOpen?.({ again: openedBefore });
      openedBefore = true;
    };
    current.onmessage = (event) => {
      if (!closed && event.data !== "pong") {
        handlers.onMessage?.(parse(event.data));
      }
    };
    current.onclose = () => {
      stopPings();
      if (closed) {
        return;
      }
      handlers.onClose?.();
      timer = setTimer(connect, Math.min(LONGEST_DELAY, FIRST_DELAY * 2 ** attempts));
      attempts += 1;
    };
  }

  connect();

  return {
    close() {
      closed = true;
      stopPings();
      if (timer !== null) {
        clearTimer(timer);
      }
      if (socket.readyState !== Socket.CONNECTING) {
        socket.close();
      }
    },
  };
}
