const LIVE_RELOAD_DELAY_MS = 250;

export function createLiveReload(
  load,
  {
    setTimer = (callback, delay) => setTimeout(callback, delay),
    clearTimer = (id) => clearTimeout(id),
  } = {}
) {
  let timer = null;

  function cancel() {
    if (timer !== null) {
      clearTimer(timer);
      timer = null;
    }
  }

  function reload() {
    cancel();
    return load();
  }

  function reloadSoon() {
    cancel();
    timer = setTimer(reload, LIVE_RELOAD_DELAY_MS);
  }

  return { reload, reloadSoon, cancel };
}
