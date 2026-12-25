import { useI18n } from "../../i18n";
import ExpeditionIcon from "./ExpeditionIcon.jsx";

export default function Stepper({ label, value, onStep }) {
  const { t } = useI18n();

  return (
    <div className="stepper" role="group" aria-label={label}>
      <span>{label}</span>
      <button
        type="button"
        className="stepButton"
        aria-label={t("obsConfig.less", { name: label })}
        onClick={() => onStep(-1)}
      >
        <ExpeditionIcon name="minus" size={16} />
      </button>
      <output>{value}</output>
      <button
        type="button"
        className="stepButton"
        aria-label={t("obsConfig.more", { name: label })}
        onClick={() => onStep(1)}
      >
        <ExpeditionIcon name="plus" size={16} />
      </button>
    </div>
  );
}
