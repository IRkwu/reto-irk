import { useRef } from "react";
import { useI18n } from "../../i18n";
import ExpeditionIcon from "./ExpeditionIcon.jsx";

export default function Stepper({ label, value, onStep, slider = null }) {
  const { t } = useI18n();
  const isSlidingRef = useRef(false);

  function slide(event) {
    slider.onSlide(Number(event.target.value), isSlidingRef.current);
    isSlidingRef.current = true;
  }

  function stopSliding() {
    if (isSlidingRef.current) {
      isSlidingRef.current = false;
      slider.onRelease?.();
    }
  }

  return (
    <div className={slider ? "stepper hasSlider" : "stepper"} role="group" aria-label={label}>
      <span>{label}</span>
      <button
        type="button"
        className="stepButton"
        aria-label={t("obsConfig.less", { name: label })}
        onClick={() => onStep(-1)}
      >
        <ExpeditionIcon name="minus" size={16} />
      </button>
      {slider ? (
        <input
          type="range"
          aria-label={label}
          aria-valuetext={value}
          min={slider.min}
          max={slider.max}
          step={slider.step}
          value={slider.value}
          style={{ "--filled": `${((slider.value - slider.min) / (slider.max - slider.min)) * 100}%` }}
          onChange={slide}
          onPointerUp={stopSliding}
          onPointerCancel={stopSliding}
          onKeyUp={stopSliding}
          onBlur={stopSliding}
        />
      ) : null}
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
