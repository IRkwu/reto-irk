import { useI18n } from "../../i18n";
import ExpeditionIcon from "../Expedition/ExpeditionIcon.jsx";

export default function SpinActions({
  phase,
  hasResult,
  isWorking,
  assignLabel,
  spinButtonRef,
  assignButtonRef,
  onRoll,
  onAssign,
}) {
  const { t } = useI18n();
  const spinLabel = phase === "rolling" ? "spinning" : hasResult ? "spinAgain" : "spin";

  return (
    <>
      <button
        ref={spinButtonRef}
        type="button"
        className="outline"
        data-spin
        disabled={isWorking}
        onClick={onRoll}
      >
        {spinLabel === "spin" ? <ExpeditionIcon name="dice" /> : null}
        {t(`roulette.${spinLabel}`)}
      </button>
      <button
        ref={assignButtonRef}
        type="button"
        className="primary"
        disabled={isWorking || !hasResult}
        onClick={onAssign}
      >
        {assignLabel}
      </button>
    </>
  );
}
