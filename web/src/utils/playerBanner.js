export const BANNERS = [
  { tone: "blood", dino: { id: null, name: "Reaper", image_url: "/assets/dinos/reaper.webp" } },
  { tone: "abyss", dino: { id: null, name: "Basilisk", image_url: "/assets/dinos/basilisk.webp" } },
  { tone: "forest", dino: { id: null, name: "Argentavis", image_url: "/assets/dinos/argentavis.webp" } },
  { tone: "canyon", dino: { id: null, name: "Megatherium", image_url: "/assets/dinos/megatherium.webp" } },
  { tone: "dunes", dino: { id: null, name: "Thorny Dragon", image_url: "/assets/dinos/thorny_dragon.webp" } },
  { tone: "nebula", dino: { id: null, name: "Shadowmane", image_url: "/assets/dinos/shadowmane.webp" } },
];

export function bannerOf(player) {
  const preset = BANNERS.find((banner) => banner.tone === player.banner?.tone);

  if (!preset) {
    return BANNERS[(player.id - 1) % BANNERS.length];
  }
  return player.banner.dino ? { tone: preset.tone, dino: player.banner.dino } : preset;
}

export function looksSame(a, b) {
  return (
    a.tone === b.tone && a.dino.name === b.dino.name && a.dino.image_url === b.dino.image_url
  );
}

export function withTone({ dino }, tone) {
  return dino.id === null ? BANNERS.find((banner) => banner.tone === tone) : { tone, dino };
}

export function bannerPayload({ tone, dino }) {
  return { tone, dino_id: dino.id };
}

export function shouldSendBanner(player, pickedBanner) {
  return !player || Boolean(player.banner || pickedBanner);
}
