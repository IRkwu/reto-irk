import { useI18n } from "../../i18n";
import Button from "../Expedition/Button.jsx";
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
      <Button
        ref={spinButtonRef}
        variant="outline"
        data-spin
        disabled={isWorking}
        onClick={onRoll}
      >
        {spinLabel === "spin" ? <ExpeditionIcon name="dice" /> : null}
        {t(`roulette.${spinLabel}`)}
      </Button>
      <Button
        ref={assignButtonRef}
        variant="primary"
        disabled={isWorking || !hasResult}
        onClick={onAssign}
      >
        {assignLabel}
      </Button>
    </>
  );
}
