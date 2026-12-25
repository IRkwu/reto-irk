import { useI18n } from "../../i18n";
import RouletteScreen from "./RouletteScreen.jsx";
import SpinActions from "./SpinActions.jsx";
import { useRoulette } from "./useRoulette.js";

export default function RouletteDialog({ kind, pool, zones, onRoll, onAssign, ...scene }) {
  const { t } = useI18n();
  const {
    spin, rolledLists, phase, result, error, resetCount, isWorking, assignButtonRef, spinButtonRef, roll, land, assign,
  } = useRoulette({ onRoll, onAssign });
  const lists = rolledLists ?? { pool, zones };

  return (
    <RouletteScreen
      {...scene}
      kind={kind}
      pool={lists.pool}
      zones={lists.zones}
      spin={spin}
      phase={phase}
      result={result}
      error={error}
      resetCount={resetCount}
      busy={isWorking}
      onLanded={land}
      actions={
        <SpinActions
          phase={phase}
          hasResult={Boolean(result)}
          isWorking={isWorking}
          assignLabel={t(kind === "zone" ? "roulette.assignZone" : "roulette.assignDino")}
          spinButtonRef={spinButtonRef}
          assignButtonRef={assignButtonRef}
          onRoll={roll}
          onAssign={assign}
        />
      }
    />
  );
}
