import { useState } from "react";
import { useI18n } from "../../i18n";
import { mapImageOf } from "../../utils/mapImages";
import Avatar from "../Expedition/Avatar.jsx";
import Dialog from "../Expedition/Dialog.jsx";
import DinoWheel from "./DinoWheel.jsx";
import SpinActions from "./SpinActions.jsx";
import { useRoulette } from "./useRoulette.js";
import { prefersCalm } from "./wheel.js";
import ZoneRoulette from "./ZoneRoulette.jsx";

function DinoRoulette({ player, map, pool, onRoll, onAssign, onBusyChange }) {
  const { t } = useI18n();
  const {
    spin, phase, result, error, resetCount, isWorking, assignButtonRef, spinButtonRef, roll, land, assign,
  } = useRoulette({ kind: "dino", onRoll, onAssign, onBusyChange });
  const isMixing = !spin && pool.length > 1 && !prefersCalm();
  const countKey = pool.length === 1 ? "roulette.dinosInPlayOne" : "roulette.dinosInPlayMany";

  return (
    <div className={`spinPanel ${result ? "landed" : ""} ${isMixing ? "mixing" : ""}`}>
      <div className="person">
        <Avatar player={player} />
        <div>
          <h3>{player.name}</h3>
          <small>
            {map.name} · {t(countKey, { count: pool.length })}
          </small>
        </div>
      </div>
      <DinoWheel
        key={resetCount}
        pool={pool}
        mapImage={mapImageOf(map)}
        spin={spin}
        onLanded={land}
      />
      <div className="screenTitle" aria-live="polite">
        {result?.name}
      </div>
      {error ? <p className="zoneIssue" role="alert">{error}</p> : null}
      <div className="actions">
        <SpinActions
          phase={phase}
          hasResult={Boolean(result)}
          isWorking={isWorking}
          assignLabel={t("roulette.assignDino")}
          spinButtonRef={spinButtonRef}
          assignButtonRef={assignButtonRef}
          onRoll={roll}
          onAssign={assign}
        />
      </div>
    </div>
  );
}

export default function RouletteDialog({ open, kind, onClose, ...panel }) {
  const { t } = useI18n();
  const [busy, setBusy] = useState(false);
  const isZone = kind === "zone";

  return (
    <Dialog
      open={open}
      bare={isZone}
      busy={busy}
      title={t(isZone ? "roulette.zoneTitle" : "roulette.dinoTitle")}
      className={isZone ? "chooser zonePick zoneSpin" : undefined}
      onClose={onClose}
    >
      {isZone ? (
        <ZoneRoulette {...panel} onBusyChange={setBusy} onClose={onClose} />
      ) : (
        <DinoRoulette {...panel} onBusyChange={setBusy} />
      )}
    </Dialog>
  );
}
