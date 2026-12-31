import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { overlayService } from "../services/overlayService";
import { clearOverlaps, measureBlocks } from "../utils/overlayGeometry.js";
import { createLayout, normalizeLayout } from "../utils/overlayLayout.js";
import { createSaveQueue } from "../utils/saveQueue.js";
import { WINDOW_ID } from "../utils/windowId.js";
import { useLiveSocket } from "./useLiveSocket";

const HISTORY_LIMIT = 40;

function layoutBody(layout) {
  return { layout, source: WINDOW_ID };
}

export function useOverlayEditor({ playerId, sceneRef }) {
  const [layouts, setLayouts] = useState(null);
  const [history, setHistory] = useState([]);
  const [connectedIds, setConnectedIds] = useState([]);
  const [hasLoadFailed, setHasLoadFailed] = useState(false);
  const [hasSaveFailed, setHasSaveFailed] = useState(false);
  const layoutsRef = useRef({});
  const isLoadedRef = useRef(false);
  const revisionsRef = useRef({});
  const skippedRef = useRef({});
  const relocateRef = useRef(null);
  const slideStartRef = useRef(null);
  const queueRef = useRef(null);

  const layout = layouts ? layouts[playerId] || createLayout() : null;

  const put = useCallback((id, next) => {
    layoutsRef.current = { ...layoutsRef.current, [id]: next };
    if (isLoadedRef.current) {
      setLayouts(layoutsRef.current);
    }
  }, []);

  const receive = useCallback(
    ({ player_id: id, revision, layout: next }) => {
      if (revision <= (revisionsRef.current[id] || 0)) {
        return;
      }
      revisionsRef.current[id] = revision;
      put(id, normalizeLayout(next));
      setHistory((current) => current.filter((step) => step.playerId !== id));
    },
    [put]
  );

  useEffect(() => {
    let isMounted = true;
    const queue = createSaveQueue({
      send: (id, next) => overlayService.saveLayout(id, layoutBody(next)),
      onSaved: (id, saved) => {
        if (!isMounted) {
          return;
        }
        const skipped = skippedRef.current[id];
        delete skippedRef.current[id];
        revisionsRef.current[id] = saved.revision;
        if (skipped && !queue.has(id)) {
          receive(skipped);
        }
      },
      onFail: () => isMounted && setHasSaveFailed(true),
      onRecover: () => isMounted && setHasSaveFailed(false),
    });
    queueRef.current = queue;

    function sendRest() {
      queue.flush((id, next) => {
        overlayService.saveLayout(id, layoutBody(next), { keepalive: true }).catch(() => {});
      });
    }

    window.addEventListener("pagehide", sendRest);
    return () => {
      isMounted = false;
      window.removeEventListener("pagehide", sendRest);
      queue.retry();
    };
  }, [receive]);

  const load = useCallback(async () => {
    try {
      const saved = await overlayService.listLayouts();
      saved.forEach((item) => {
        if (!queueRef.current.has(item.player_id)) {
          receive(item);
        }
      });
      isLoadedRef.current = true;
      setLayouts(layoutsRef.current);
      setHasLoadFailed(false);
    } catch {
      setHasLoadFailed(true);
    }
  }, [receive]);

  useEffect(() => {
    load();
  }, [load]);

  const recover = useCallback(async () => {
    await load();
    queueRef.current.retry();
  }, [load]);

  const handleMessage = useCallback(
    (message) => {
      if (message.type === "presence") {
        setConnectedIds(message.connected);
      }
      if (message.type !== "layout" || message.source === WINDOW_ID) {
        return;
      }
      if (queueRef.current.has(message.player_id)) {
        skippedRef.current[message.player_id] = message;
        return;
      }
      receive(message);
    },
    [receive]
  );

  const isOnline = useLiveSocket("/ws/overlay-layouts", {
    onMessage: handleMessage,
    onReconnect: recover,
    isPrivate: true,
  });

  const readLayout = useCallback(() => layoutsRef.current[playerId] || createLayout(), [playerId]);

  const store = useCallback(
    (next) => {
      put(playerId, next);
      queueRef.current.push(playerId, next);
    },
    [playerId, put]
  );

  const remember = useCallback(
    (previous) => {
      setHistory((current) => [...current, { playerId, layout: previous }].slice(-HISTORY_LIMIT));
    },
    [playerId]
  );

  const change = useCallback(
    (update, { relocate = false, isNew = false, isContinued = false } = {}) => {
      if (!isContinued) {
        const current = readLayout();
        slideStartRef.current = {
          layout: current,
          before: relocate && sceneRef.current ? measureBlocks(sceneRef.current, current) : null,
        };
        remember(current);
      }
      const { layout: previous, before } = slideStartRef.current;
      const next = update(previous);
      relocateRef.current = null;
      if (isNew) {
        relocateRef.current = { before: [] };
      } else if (before) {
        relocateRef.current = { before };
      }
      store(next);
    },
    [readLayout, remember, sceneRef, store]
  );

  const changeBlock = useCallback(
    (id, fields, options) =>
      change(
        (current) => ({
          ...current,
          blocks: { ...current.blocks, [id]: { ...current.blocks[id], ...fields } },
        }),
        options
      ),
    [change]
  );

  const drag = useCallback(
    (id, own) => {
      const current = readLayout();
      store({ ...current, blocks: { ...current.blocks, [id]: own } });
    },
    [readLayout, store]
  );

  const undo = useCallback(() => {
    const previous = history.findLast((step) => step.playerId === playerId);
    if (previous) {
      setHistory(history.filter((step) => step !== previous));
      store(previous.layout);
    }
  }, [history, playerId, store]);

  useLayoutEffect(() => {
    if (!layout || !sceneRef.current) {
      return;
    }
    const isUnsaved = !layoutsRef.current[playerId];
    const pending = relocateRef.current;
    if (!isUnsaved && !pending) {
      return;
    }
    relocateRef.current = null;
    const cleared = clearOverlaps(layout, measureBlocks(sceneRef.current, layout), pending?.before);
    if (isUnsaved) {
      put(playerId, cleared);
      return;
    }
    if (JSON.stringify(cleared) !== JSON.stringify(layout)) {
      store(cleared);
    }
  }, [layout, playerId, put, sceneRef, store]);

  return {
    layout,
    layouts,
    connectedIds: isOnline ? connectedIds : [],
    canUndo: history.some((step) => step.playerId === playerId),
    hasLoadFailed,
    hasSaveFailed,
    readLayout,
    change,
    changeBlock,
    drag,
    remember,
    undo,
    reload: load,
    retrySave: () => queueRef.current.retry(),
  };
}
