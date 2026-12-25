import { useState } from "react";
import { useI18n } from "../../i18n";
import RouletteScreen from "./RouletteScreen.jsx";
import SpinActions from "./SpinActions.jsx";

export default function WatchedRoulette({ roulette, participants, map, game, onClose }) {
  const { t } = useI18n();
  const [landedSpin, setLandedSpin] = useState(null);
  const { kind, player_id: participantId, pool, zones, spin } = roulette;
  const participant = participants.find(({ id }) => id === participantId);

  if (!participant) {
    return null;
  }

  const hasLanded = Boolean(spin) && landedSpin === spin;
  const spinPhase = hasLanded ? "landed" : "rolling";
  const phase = spin ? spinPhase : "ready";

  return (
    <RouletteScreen
      kind={kind}
      player={participant.player}
      participantId={participantId}
      participants={participants}
      map={map}
      game={game}
      zones={zones}
      pool={pool}
      spin={spin}
      phase={phase}
      result={hasLanded ? spin.item : null}
      onLanded={() => setLandedSpin(spin)}
      actions={
        <SpinActions
          phase={phase}
          hasResult={hasLanded}
          isWorking
          assignLabel={t(kind === "zone" ? "roulette.assignZone" : "roulette.assignDino")}
        />
      }
      onClose={onClose}
    />
  );
}
