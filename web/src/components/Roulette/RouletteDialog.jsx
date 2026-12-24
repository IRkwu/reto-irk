import { useEffect, useRef, useState } from "react";
import { useI18n } from "../../i18n";
import { mapImageOf } from "../../utils/mapImages";
import { splitZone } from "../../utils/zones.js";
import Avatar from "../Expedition/Avatar.jsx";
import Dialog from "../Expedition/Dialog.jsx";
import ExpeditionIcon from "../Expedition/ExpeditionIcon.jsx";
import DinoWheel from "./DinoWheel.jsx";
import { prefersCalm } from "./wheel.js";
import ZoneBoard from "./ZoneBoard.jsx";

function RoulettePanel({ kind, player, map, pool, onRoll, onAssign, onBusyChange }) {
  const { t } = useI18n();
  const [spin, setSpin] = useState(null);
  const [phase, setPhase] = useState("ready");
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const [resetCount, setResetCount] = useState(0);
  const assignButtonRef = useRef(null);
  const spinButtonRef = useRef(null);
  const isZone = kind === "zone";
  const isWorking = ["rolling", "assigning"].includes(phase);
  const isMixing = !isZone && !spin && pool.length > 1 && !prefersCalm();
  const countKey = `${isZone ? "zones" : "dinos"}InPlay${pool.length === 1 ? "One" : "Many"}`;

  useEffect(() => {
    if (phase === "landed") {
      assignButtonRef.current.focus({ preventScroll: true });
    }
  }, [phase]);

  useEffect(() => {
    if (resetCount) {
      spinButtonRef.current.focus({ preventScroll: true });
    }
  }, [resetCount]);

  function changePhase(next) {
    setPhase(next);
    onBusyChange(["rolling", "assigning"].includes(next));
  }

  async function roll() {
    setError("");
    setResult(null);
    changePhase("rolling");
    try {
      setSpin({ [kind]: await onRoll() });
    } catch (err) {
      setError(err.message || t("roulette.rollError"));
      setSpin(null);
      setResetCount((count) => count + 1);
      changePhase("ready");
    }
  }

  function land(item) {
    setResult(item);
    changePhase("landed");
  }

  async function assign() {
    setError("");
    changePhase("assigning");
    try {
      await onAssign(result);
    } catch (err) {
      setError(err.message || t("roulette.assignError"));
      changePhase("landed");
    }
  }

  const resultName = result && (isZone ? splitZone(result.name).name : result.name);
  const spinLabel = phase === "rolling" ? "spinning" : result ? "spinAgain" : "spin";

  return (
    <div className={`spinPanel ${result ? "landed" : ""} ${isMixing ? "mixing" : ""}`}>
      <div className="person">
        <Avatar player={player} />
        <div>
          <h3>{player.name}</h3>
          <small>
            {map.name} · {t(`roulette.${countKey}`, { count: pool.length })}
          </small>
        </div>
      </div>
      {isZone ? (
        <ZoneBoard key={resetCount} pool={pool} spin={spin} onLanded={land} />
      ) : (
        <DinoWheel
          key={resetCount}
          pool={pool}
          mapImage={mapImageOf(map)}
          spin={spin}
          onLanded={land}
        />
      )}
      <div className={isZone ? "prize" : "screenTitle"} aria-live="polite">
        {resultName}
      </div>
      {error ? <p className="zoneIssue" role="alert">{error}</p> : null}
      <div className="actions">
        <button
          ref={spinButtonRef}
          type="button"
          className="outline"
          disabled={isWorking}
          onClick={roll}
        >
          {spinLabel === "spin" ? <ExpeditionIcon name="dice" /> : null}
          {t(`roulette.${spinLabel}`)}
        </button>
        <button
          ref={assignButtonRef}
          type="button"
          className="primary"
          disabled={isWorking || !result}
          onClick={assign}
        >
          {t(isZone ? "roulette.assignZone" : "roulette.assignDino")}
        </button>
      </div>
    </div>
  );
}

export default function RouletteDialog({ open, kind, onClose, ...panel }) {
  const { t } = useI18n();
  const [busy, setBusy] = useState(false);

  return (
    <Dialog
      open={open}
      busy={busy}
      title={t(kind === "zone" ? "roulette.zoneTitle" : "roulette.dinoTitle")}
      onClose={onClose}
    >
      <RoulettePanel {...panel} kind={kind} onBusyChange={setBusy} />
    </Dialog>
  );
}
