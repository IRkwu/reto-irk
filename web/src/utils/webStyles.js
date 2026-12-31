export const STYLE_STORAGE_KEY = "reto-irk-style";
export const DEFAULT_STYLE_ID = "original";

export const webStyles = [
  { id: "original" },
  { id: "tek" },
  { id: "scoreboard" },
  { id: "primitive" },
];

export function getWebStyle(styleId) {
  return webStyles.find((style) => style.id === styleId) || getWebStyle(DEFAULT_STYLE_ID);
}

export function getStoredStyleId() {
  try {
    return getWebStyle(window.localStorage.getItem(STYLE_STORAGE_KEY)).id;
  } catch {
    return DEFAULT_STYLE_ID;
  }
}
