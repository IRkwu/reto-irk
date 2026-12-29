import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import ExpeditionLayout from "../../components/Expedition/ExpeditionLayout.jsx";
import StateNotice from "../../components/Expedition/StateNotice.jsx";
import { useNotifications } from "../../components/Notifications";
import { OverlayDefs } from "../../components/OverlayScene/OverlayInk.jsx";
import OverlayScene from "../../components/OverlayScene/OverlayScene.jsx";
import { useAlertQueue } from "../../hooks/useAlertQueue.js";
import { useOverlayEditor } from "../../hooks/useOverlayEditor.js";
import { useOverlayTurn } from "../../hooks/useOverlayTurn.js";
import { useOwnImage } from "../../hooks/useOwnImage.js";
import { useReturnTarget } from "../../hooks/useReturnTarget";
import { useI18n } from "../../i18n";
import { openOverlayChannel } from "../../services/overlayChannel.js";
import { overlayService } from "../../services/overlayService.js";
import { pickObsPlayer, readObsPlayer, storeObsPlayer } from "../../utils/obsLink.js";
import { createLayout } from "../../utils/overlayLayout.js";
import { sampleEvents, stillAlerts } from "../../utils/overlaySamples.js";
import BlockSettings from "./BlockSettings.jsx";
import ObsPanel, { ObsTitle } from "./ObsPanel.jsx";
import ObsStage from "./ObsStage.jsx";
import SoundsDialog from "./SoundsDialog.jsx";

const BACKDROP_CLASSES = { night: "showsNight", day: "showsDay", empty: "showsGrid", image: "showsImage" };
const EXAMPLE_FIELDS = ["animation", "enterFrom", "side", "align"];

export default function ObsEditor({ data, mustParticipate }) {
  const { language, t } = useI18n();
  const { error, info } = useNotifications();
  const navigate = useNavigate();
  const returnTarget = useReturnTarget();
  const { players, challengeId, overlay } = data;
  const sceneRef = useRef(null);
  const measureRef = useRef(null);
  const channelRef = useRef(null);
  const fileRef = useRef(null);
  const exampleRef = useRef(0);
  const [playerId, setPlayerId] = useState(() =>
    pickObsPlayer({
      players,
      participantIds: overlay.players.map((player) => player.id_player),
      storedId: readObsPlayer(),
      mustParticipate,
    })
  );
  const [selectedId, setSelectedId] = useState(null);
  const [backdrop, setBackdrop] = useState("night");
  const [isSoundsOpen, setIsSoundsOpen] = useState(false);
  const ownImage = useOwnImage();
  const editor = useOverlayEditor({ playerId, sceneRef: measureRef });
  const { alerts, lives, show, showLives, clear } = useAlertQueue();
  const { layout, undo } = editor;
  const turn = useOverlayTurn(layout?.blocks.pending.every ?? 8);
  const playerName = players.find((player) => player.id === playerId)?.name;

  useEffect(() => {
    const channel = openOverlayChannel();
    channelRef.current = channel;
    return () => channel.close();
  }, []);

  function selectPlayer(id) {
    storeObsPlayer(id);
    clear();
    setSelectedId(null);
    setPlayerId(id);
    if (challengeId) {
      channelRef.current.postMessage({ type: "watch", playerId: id, challengeId, language });
    }
  }

  function toggleBlock(id) {
    if (selectedId === id) {
      setSelectedId(null);
      return;
    }
    setSelectedId(id);
    if (!layout.blocks[id].visible) {
      editor.changeBlock(id, { visible: true });
    }
  }

  function showExample() {
    const own = editor.readLayout().blocks.alerts;
    const events = sampleEvents(overlay).filter((event) => own.kinds[event.event_type]);
    if (!events.length) {
      return;
    }
    const event = events[exampleRef.current % events.length];
    exampleRef.current += 1;
    show([event], own);
    channelRef.current.postMessage({ type: "examples", playerId, events: [event] });
  }

  async function testSound(kind) {
    try {
      const { delivered } = await overlayService.testAlert(playerId, kind);
      if (!delivered) {
        info(t("obsConfig.notConnected", { name: playerName }));
      }
    } catch {
      error(t("obsConfig.testError"));
    }
  }

  function changeSelected(fields, options) {
    editor.changeBlock(selectedId, fields, options);
    if (fields.warning) {
      showLives(fields.warning);
      channelRef.current.postMessage({ type: "lives", playerId, lives: fields.warning });
    }
    if (selectedId === "alerts" && EXAMPLE_FIELDS.some((field) => field in fields)) {
      showExample();
    }
  }

  function hideBlock(id) {
    editor.changeBlock(id, { visible: false });
    setSelectedId(null);
  }

  function copyLayout(sourceId) {
    const source = editor.layouts[sourceId];
    editor.change(() => (source ? structuredClone(source) : createLayout()), { isNew: !source });
  }

  async function applyImage(file) {
    if (await ownImage.chooseImage(file)) {
      setBackdrop("image");
    } else {
      error(t("obsConfig.badImage"));
    }
  }

  function changeBackdrop(next) {
    if (next === "image" && !ownImage.image) {
      fileRef.current.click();
      return;
    }
    setBackdrop(next);
  }

  function removeImage() {
    ownImage.removeImage();
    setBackdrop("night");
  }

  function chooseFile(event) {
    const [file] = event.target.files;
    event.target.value = "";
    if (file) {
      applyImage(file);
    }
  }

  const applyImageRef = useRef(applyImage);

  useEffect(() => {
    applyImageRef.current = applyImage;
  });

  useEffect(() => {
    function allowDrop(event) {
      event.preventDefault();
    }
    function dropImage(event) {
      event.preventDefault();
      const file = event.dataTransfer.files[0];
      if (file) {
        applyImageRef.current(file);
      }
    }
    window.addEventListener("dragover", allowDrop);
    window.addEventListener("drop", dropImage);
    return () => {
      window.removeEventListener("dragover", allowDrop);
      window.removeEventListener("drop", dropImage);
    };
  }, []);

  useEffect(() => {
    function handleKeys(event) {
      const isTyping = event.target.matches?.("input:not([type=checkbox])");
      if ((event.ctrlKey || event.metaKey) && !event.shiftKey && event.key.toLowerCase() === "z" && !isTyping) {
        event.preventDefault();
        undo();
      }
      if (event.key === "Escape" && !document.querySelector("dialog[open]")) {
        setSelectedId(null);
      }
    }
    window.addEventListener("keydown", handleKeys);
    return () => window.removeEventListener("keydown", handleKeys);
  }, [undo]);

  if (!layout) {
    return (
      <ExpeditionLayout>
        {editor.hasLoadFailed ? (
          <StateNotice
            kind="error"
            message={t("obsConfig.loadError")}
            actionLabel={t("common.retry")}
            onAction={editor.reload}
          />
        ) : (
          <StateNotice kind="loading" />
        )}
      </ExpeditionLayout>
    );
  }

  const goBack = () => navigate(returnTarget);

  return (
    <ExpeditionLayout fullHeight mainClass="obsPage">
      <OverlayDefs />
      <ObsPanel
        players={players}
        playerId={playerId}
        challengeId={challengeId}
        overlay={overlay}
        editor={editor}
        selectedId={selectedId}
        backdrop={backdrop}
        onBack={goBack}
        onSelectPlayer={selectPlayer}
        onCopy={copyLayout}
        onToggleBlock={toggleBlock}
        onBackdrop={changeBackdrop}
        onChangeImage={() => fileRef.current.click()}
        onRemoveImage={removeImage}
        onChangeSound={(sound) => editor.changeBlock("alerts", { sound })}
        onOpenSounds={() => setIsSoundsOpen(true)}
      />
      <input ref={fileRef} type="file" accept="image/png,image/jpeg,image/webp" hidden onChange={chooseFile} />
      <div className="obsStage">
        <ObsTitle className="obsTitle onTop" heading="b" canUndo={editor.canUndo} onBack={goBack} onUndo={undo} />
        <ObsStage
          backdropClass={BACKDROP_CLASSES[backdrop]}
          backdropStyle={backdrop === "image" ? { "--own-image": `url(${ownImage.image})` } : undefined}
          layout={layout}
          scene={{
            overlay,
            playerId,
            alerts: alerts.length ? alerts : stillAlerts(overlay, layout.blocks.alerts),
            lives,
            turn,
          }}
          sceneRef={sceneRef}
          selectedId={selectedId}
          readLayout={editor.readLayout}
          onSelect={setSelectedId}
          onDrag={editor.drag}
          onDragEnd={editor.remember}
          onPlace={(id, own) => editor.changeBlock(id, own)}
        >
          <BlockSettings
            id={selectedId}
            layout={layout}
            overlay={overlay}
            playerId={playerId}
            playerName={playerName}
            onChange={changeSelected}
            onHide={() => hideBlock(selectedId)}
            onClose={() => setSelectedId(null)}
          />
        </ObsStage>
      </div>
      <div className="obsProbes" aria-hidden="true" inert>
        <OverlayScene
          sceneRef={measureRef}
          layout={layout}
          overlay={overlay}
          playerId={playerId}
          alerts={stillAlerts(overlay, layout.blocks.alerts)}
        />
      </div>
      {isSoundsOpen ? (
        <SoundsDialog
          own={layout.blocks.alerts}
          isConnected={editor.connectedIds.includes(playerId)}
          onChange={(fields) => editor.changeBlock("alerts", fields)}
          onTest={testSound}
          onClose={() => setIsSoundsOpen(false)}
        />
      ) : null}
    </ExpeditionLayout>
  );
}
