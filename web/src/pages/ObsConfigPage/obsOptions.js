import { RANGES } from "../../utils/overlayLayout.js";

export const RELOCATE = { relocate: true };

export const textOptions = (t, keys) => Object.entries(keys).map(([id, key]) => ({ id, content: t(`obsConfig.${key}`) }));

export const alignOptions = (t, aligns) => aligns.map((id) => ({ id, content: t(`obsConfig.${id}`) }));

export function sliderOf(own, field, onChange, options) {
  const [min, max, step] = RANGES[field];
  return {
    min,
    max,
    step,
    value: own[field],
    onSlide: (value, isContinued) => onChange({ [field]: value }, { ...options, isContinued }),
  };
}

export const percent = (value) => `${Math.round(value * 100)} %`;
