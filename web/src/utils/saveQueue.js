export function createSaveQueue({
  send,
  onSaved,
  onFail,
  onRecover,
  interval = 150,
  setTimer = setTimeout,
}) {
  const waiting = new Map();
  let sending = null;
  let busy = false;
  let failed = false;

  async function run() {
    if (busy || failed || !waiting.size) {
      return;
    }
    const [key, value] = waiting.entries().next().value;
    waiting.delete(key);
    busy = true;
    sending = key;

    try {
      const result = await send(key, value);
      sending = null;
      onSaved(key, result);
    } catch (error) {
      sending = null;
      if (!waiting.has(key)) {
        waiting.set(key, value);
      }
      failed = true;
      onFail(error);
    }

    setTimer(() => {
      busy = false;
      run();
    }, interval);
  }

  function retry() {
    if (failed) {
      failed = false;
      onRecover();
    }
    run();
  }

  return {
    push(key, value) {
      waiting.set(key, value);
      retry();
    },
    retry,
    has: (key) => sending === key || waiting.has(key),
    flush(sendNow) {
      const rest = [...waiting.entries()];
      waiting.clear();
      rest.forEach(([key, value]) => sendNow(key, value));
    },
  };
}
