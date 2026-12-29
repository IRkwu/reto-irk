import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import ExpeditionIcon from "../../components/Expedition/ExpeditionIcon.jsx";
import { OverlayDefs } from "../../components/OverlayScene/OverlayInk.jsx";
import OverlayScene from "../../components/OverlayScene/OverlayScene.jsx";
import { useAlertQueue } from "../../hooks/useAlertQueue";
import { useOverlayFeed } from "../../hooks/useOverlayFeed";
import { useOverlayTurn } from "../../hooks/useOverlayTurn";
import { useI18n } from "../../i18n";
import { openOverlayChannel } from "../../services/overlayChannel";
import { soundFor, soundKindOf, tamedDinoOf } from "../../utils/overlayFeed.js";
import { clearOverlaps, fitStage, measureBlocks } from "../../utils/overlayGeometry.js";
import { createLayout } from "../../utils/overlayLayout.js";
import { sampleEvents } from "../../utils/overlaySamples.js";
import { playOverlaySound, soundFileFor } from "../../utils/overlaySounds.js";
import { SOUND_FILES } from "../../utils/soundFiles.js";
import "./OverlayPage.css";

const IDLE_MS = 2500;

function useWindowSize() {
  const [size, setSize] = useState(() => ({ width: window.innerWidth, height: window.innerHeight }));

  useEffect(() => {
    const update = () => setSize({ width: window.innerWidth, height: window.innerHeight });
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, []);

  return size;
}

function FullscreenButton() {
  const { t } = useI18n();
  const [isIdle, setIsIdle] = useState(false);

  useEffect(() => {
    let timer = window.setTimeout(() => setIsIdle(true), IDLE_MS);
    const wake = () => {
      setIsIdle(false);
      window.clearTimeout(timer);
      timer = window.setTimeout(() => setIsIdle(true), IDLE_MS);
    };
    window.addEventListener("pointermove", wake);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("pointermove", wake);
    };
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle("overlayIdle", isIdle);
    return () => document.documentElement.classList.remove("overlayIdle");
  }, [isIdle]);

  return (
    <button type="button" className="overlayFullscreen" onClick={() => document.documentElement.requestFullscreen()}>
      <ExpeditionIcon name="fullscreen" />
      {t("overlay.fullscreen")}
    </button>
  );
}

export default function OverlayPage() {
  const { challengeId } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { language, setLanguage, t } = useI18n();
  const size = useWindowSize();
  const sceneRef = useRef(null);
  const [initial, setInitial] = useState(createLayout);
  const { alerts, lives, show, showLives, clear } = useAlertQueue();
  const isPreview = searchParams.has("preview") && !window.obsstudio;
  const playerId = Number(searchParams.get("player")) || null;
  const requestedLanguage = searchParams.get("lang");
  const layoutRef = useRef(initial);

  const announce = useCallback(
    (events, soundKind) => {
      const own = layoutRef.current.blocks.alerts;
      show(events, own);
      if (!isPreview) {
        const soundId = soundFor(soundKind, own, SOUND_FILES);
        playOverlaySound(soundFileFor(soundId, tamedDinoOf(events), SOUND_FILES), own.volume);
      }
    },
    [isPreview, show]
  );
  const overlayRef = useRef(null);
  const handleTest = useCallback(
    (kind) => {
      if (overlayRef.current) {
        announce(sampleEvents(overlayRef.current).filter((event) => event.event_type === kind).slice(0, 1), kind);
      }
    },
    [announce]
  );
  const handleEvents = useCallback(
    (events) => announce(events, soundKindOf(events, layoutRef.current.blocks.alerts, SOUND_FILES)),
    [announce]
  );

  const { overlay, layout: savedLayout, isReady } = useOverlayFeed({
    challengeId,
    playerId,
    asEditor: isPreview,
    onEvents: handleEvents,
    onTest: handleTest,
  });
  const layout = savedLayout || initial;
  const turn = useOverlayTurn(layout.blocks.pending.every);
  const playerCount = overlay?.players.length;

  useEffect(() => {
    layoutRef.current = layout;
    overlayRef.current = overlay;
  }, [layout, overlay]);

  useEffect(() => {
    if (requestedLanguage && requestedLanguage !== language) {
      setLanguage(requestedLanguage, { remember: false });
    }
  }, [language, requestedLanguage, setLanguage]);

  useEffect(() => {
    document.title = overlay ? `${isPreview ? t("overlay.preview") : "OBS"} · ${overlay.challenge_name}` : "OBS";
  }, [isPreview, overlay, t]);

  useLayoutEffect(() => {
    if (!savedLayout && isReady && playerCount !== undefined) {
      const base = createLayout();
      setInitial(clearOverlaps(base, measureBlocks(sceneRef.current, base)));
    }
  }, [isReady, playerCount, savedLayout]);

  useEffect(() => {
    if (!isPreview) {
      return undefined;
    }
    const channel = openOverlayChannel((message) => {
      if (message.type === "watch") {
        clear();
        navigate(`/obs/${message.challengeId}?player=${message.playerId}&lang=${message.language}&preview=1`, {
          replace: true,
        });
      }
      if (message.playerId !== playerId) {
        return;
      }
      if (message.type === "examples") {
        show(message.events, layoutRef.current.blocks.alerts);
      }
      if (message.type === "lives") {
        showLives(message.lives);
      }
    });
    return () => channel.close();
  }, [clear, isPreview, navigate, playerId, show, showLives]);

  const stage = fitStage(size.width, size.height, layout.format);

  return (
    <div className={isPreview ? "overlayPage isPreview" : "overlayPage"}>
      <OverlayDefs />
      {isPreview ? (
        <div
          className="overlayFrame"
          aria-hidden="true"
          style={{ left: stage.left, top: stage.top, width: stage.width, height: stage.height }}
        />
      ) : null}
      {overlay && isReady ? (
        <OverlayScene
          layout={layout}
          overlay={overlay}
          playerId={playerId}
          alerts={alerts}
          lives={lives}
          turn={turn}
          sceneRef={sceneRef}
          style={{ transform: `translate(${stage.left}px, ${stage.top}px) scale(${stage.scale})` }}
        />
      ) : null}
      {isPreview && document.fullscreenEnabled ? <FullscreenButton /> : null}
    </div>
  );
}
