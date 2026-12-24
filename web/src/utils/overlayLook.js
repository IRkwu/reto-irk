export const OVERLAY_THEMES = {
  expedition: { plate: "#121a1d", ink: "#f3f7f5", soft: "#c3cfcd", good: "#c5f578", bad: "#ff8a87" },
  graphite: { plate: "#1b1e21", ink: "#eef1f3", soft: "#b4bdc5", good: "#a9c4d8", bad: "#ff7a84" },
  "kodama-grove": { plate: "#252a21", ink: "#ecebdc", soft: "#bcc2ae", good: "#b3cb8d", bad: "#df8974" },
  "cosmic-night": { plate: "#11172b", ink: "#e8ecff", soft: "#acb6dc", good: "#a598ff", bad: "#ff6f91" },
  bubblegum: { plate: "#112833", ink: "#fcecf3", soft: "#d8abbf", good: "#f09abc", bad: "#ff6f93" },
  nature: { plate: "#112119", ink: "#e5f2e6", soft: "#b1c5b3", good: "#78bd7d", bad: "#f07878" },
  "solar-dusk": { plate: "#1d1429", ink: "#fff1df", soft: "#d3c0cb", good: "#ff9d1c", bad: "#ff6b72" },
  pastel: { plate: "#232334", ink: "#f2eff8", soft: "#c0bdd0", good: "#b6a3dc", bad: "#e08396" },
  "mocha-mousse": { plate: "#2a1e1a", ink: "#f5e9df", soft: "#cbb5a7", good: "#d3a16f", bad: "#ef766f" },
};

const FACE_COLORS = ["#f5bd8f", "#cdb9f1", "#aec7ff", "#f3a6b4"];

export function faceColor(playerId) {
  return FACE_COLORS[(playerId || 0) % FACE_COLORS.length];
}

export function sceneClassName(style) {
  return `ov-scene ov-style-${style}`;
}

export function sceneColors(theme, mapUrl) {
  const colors = OVERLAY_THEMES[theme];
  return {
    ...Object.fromEntries(Object.entries(colors).map(([name, color]) => [`--ov-${name}`, color])),
    "--ov-map": mapUrl ? `url(${JSON.stringify(mapUrl)})` : "none",
  };
}
