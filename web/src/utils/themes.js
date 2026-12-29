export const THEME_STORAGE_KEY = "reto-irk-theme";
export const MODE_STORAGE_KEY = "reto-irk-mode";
export const DEFAULT_THEME_ID = "expedition";
export const DEFAULT_MODE_ID = "system";

export const themePresets = [
  { id: "expedition" },
  { id: "obsidian" },
  { id: "swamp" },
  { id: "polar-night" },
  { id: "reef" },
  { id: "jungle" },
  { id: "volcano" },
  { id: "amethyst" },
  { id: "desert" },
];

export const modeOptions = [
  { id: "light" },
  { id: "dark" },
  { id: "system" },
];

export function getTheme(themeId) {
  return themePresets.find((theme) => theme.id === themeId) || getTheme(DEFAULT_THEME_ID);
}

export function getMode(modeId) {
  return modeOptions.find((mode) => mode.id === modeId) || getMode(DEFAULT_MODE_ID);
}

function getSystemModeId() {
  if (typeof window === "undefined" || !window.matchMedia) {
    return "dark";
  }

  return window.matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark";
}

export function getStoredThemeId() {
  try {
    return getTheme(window.localStorage.getItem(THEME_STORAGE_KEY)).id;
  } catch {
    return DEFAULT_THEME_ID;
  }
}

export function getStoredModeId() {
  try {
    return getMode(window.localStorage.getItem(MODE_STORAGE_KEY)).id;
  } catch {
    return DEFAULT_MODE_ID;
  }
}

export function applyTheme(themeId) {
  const nextTheme = getTheme(themeId);

  document.documentElement.dataset.theme = nextTheme.id;
  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, nextTheme.id);
  } catch {
    // El tema sigue funcionando aunque el navegador bloquee storage.
  }

  return nextTheme;
}

export function applyMode(modeId) {
  const nextMode = getMode(modeId);
  const appliedModeId = nextMode.id === "system" ? getSystemModeId() : nextMode.id;

  document.documentElement.dataset.mode = appliedModeId;
  document.documentElement.dataset.modePreference = nextMode.id;
  try {
    window.localStorage.setItem(MODE_STORAGE_KEY, nextMode.id);
  } catch {
    // El modo sigue funcionando aunque el navegador bloquee storage.
  }

  return nextMode;
}

export function applyThemeSettings(themeId, modeId) {
  return {
    theme: applyTheme(themeId),
    mode: applyMode(modeId),
  };
}
