import { useCallback, useEffect, useRef, useState } from "react";
import { overlayService } from "../services/overlayService";
import { readNewEvents } from "../utils/overlayFeed.js";
import { normalizeLayout } from "../utils/overlayLayout.js";
import { useAuth } from "./useAuth";
import { useChallengeSocket } from "./useChallengeSocket";
import { useLiveSocket } from "./useLiveSocket";
import { useStaleRequestGuard } from "./useStaleRequestGuard";

const OFFLINE_REFRESH_MS = 10000;
const LIVE_REFRESH_MS = 30000;

export function useOverlayFeed({ challengeId, playerId, asEditor = false, onEvents, onTest }) {
  const [overlay, setOverlay] = useState(null);
  const [saved, setSaved] = useState(null);
  const lastEventRef = useRef({ challengeId: null, id: null });
  const handlersRef = useRef({ onEvents, onTest });
  const overlayGuard = useStaleRequestGuard();
  const layoutGuard = useStaleRequestGuard();
  const { isAuthenticated } = useAuth();
  const canEdit = asEditor && isAuthenticated;

  useEffect(() => {
    handlersRef.current = { onEvents, onTest };
  }, [onEvents, onTest]);

  const receiveLayout = useCallback((next) => {
    setSaved((current) =>
      current?.playerId === next.player_id && current.revision > next.revision
        ? current
        : {
            playerId: next.player_id,
            revision: next.revision,
            layout: next.layout ? normalizeLayout(next.layout) : null,
          }
    );
  }, []);

  const loadOverlay = useCallback(async () => {
    const requestId = overlayGuard.nextRequestId();
    try {
      const next = await overlayService.getOverlay(challengeId);
      if (!overlayGuard.isCurrentRequest(requestId)) {
        return;
      }
      const seen = lastEventRef.current;
      const { lastId, fresh } = readNewEvents(
        next.recent_events,
        seen.challengeId === challengeId ? seen.id : null
      );
      lastEventRef.current = { challengeId, id: lastId };
      setOverlay(next);
      if (fresh.length) {
        handlersRef.current.onEvents(fresh);
      }
    } catch {
      return;
    }
  }, [challengeId, overlayGuard]);

  const loadLayout = useCallback(async () => {
    const requestId = layoutGuard.nextRequestId();
    if (!playerId) {
      return;
    }
    try {
      const next = await overlayService.getLayout(playerId);
      if (layoutGuard.isCurrentRequest(requestId)) {
        receiveLayout(next);
      }
    } catch (error) {
      if (error.status === 404 && layoutGuard.isCurrentRequest(requestId)) {
        receiveLayout({ player_id: playerId, revision: Infinity, layout: null });
      }
    }
  }, [layoutGuard, playerId, receiveLayout]);

  const handleLayoutMessage = useCallback(
    (message) => {
      if (message.type === "layout" && message.player_id === playerId) {
        receiveLayout(message);
      }
      if (message.type === "test") {
        handlersRef.current.onTest?.(message.kind);
      }
    },
    [playerId, receiveLayout]
  );

  const layoutPath = canEdit ? "/ws/overlay-layouts" : `/ws/overlay-layouts/${playerId}`;
  const hasChallengeSocket = useChallengeSocket(challengeId, loadOverlay);
  const hasLayoutSocket = useLiveSocket(playerId ? layoutPath : null, {
    onMessage: handleLayoutMessage,
    onReconnect: loadLayout,
    isPrivate: canEdit,
  });
  const isLive = hasChallengeSocket && (hasLayoutSocket || !playerId);

  useEffect(() => {
    loadOverlay();
  }, [loadOverlay]);

  useEffect(() => {
    loadLayout();
  }, [loadLayout]);

  useEffect(() => {
    const timer = window.setInterval(
      () => {
        loadOverlay();
        loadLayout();
      },
      isLive ? LIVE_REFRESH_MS : OFFLINE_REFRESH_MS
    );
    return () => window.clearInterval(timer);
  }, [isLive, loadLayout, loadOverlay]);

  const isReady = !playerId || saved?.playerId === playerId;
  return { overlay, layout: isReady ? saved?.layout ?? null : null, isReady };
}
