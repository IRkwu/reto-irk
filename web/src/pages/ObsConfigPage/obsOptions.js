export const RELOCATE = { relocate: true };
export const THREE_SIDES = { left: "left", center: "center", right: "right" };

export const textOptions = (t, keys) => Object.entries(keys).map(([id, key]) => ({ id, content: t(`obsConfig.${key}`) }));

export const percent = (value) => `${Math.round(value * 100)} %`;
