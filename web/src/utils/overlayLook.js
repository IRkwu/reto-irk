export const OVERLAY_THEMES = {
  expedition: { plate: "#121a1d", ink: "#f3f7f5", soft: "#c3cfcd", good: "#c5f578", bad: "#ff8a87" },
  obsidian: { plate: "#16191b", ink: "#f2f4f7", soft: "#c7cbce", good: "#ace7ff", bad: "#ff8a86" },
  swamp: { plate: "#191912", ink: "#f4f4f1", soft: "#cbcbc2", good: "#e4e052", bad: "#ff8a86" },
  "polar-night": { plate: "#151821", ink: "#f3f4f8", soft: "#c5cad7", good: "#acc3fe", bad: "#ff8a86" },
  reef: { plate: "#0e1b1d", ink: "#f0f5f6", soft: "#bdced1", good: "#ffb1c6", bad: "#fd7562" },
  jungle: { plate: "#121b17", ink: "#f1f5f3", soft: "#c2cec8", good: "#68f6bb", bad: "#ff8a86" },
  volcano: { plate: "#1d161a", ink: "#f7f3f5", soft: "#d1c7cc", good: "#ffa86d", bad: "#f9667c" },
  amethyst: { plate: "#1a171f", ink: "#f5f3f7", soft: "#ccc8d4", good: "#e2b6fe", bad: "#ff8a86" },
  desert: { plate: "#1d1712", ink: "#f7f3f1", soft: "#d1c9c2", good: "#fcd28c", bad: "#ff8a86" },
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
