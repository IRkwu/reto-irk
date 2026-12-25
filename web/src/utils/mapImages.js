function getMapImageUrl(name) {
  const slug = String(name || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");
  return slug ? `/assets/maps/${slug}.webp` : null;
}

export function mapImageOf(map) {
  return map?.image_url || getMapImageUrl(map?.name);
}

export function usesStockImage(map) {
  const stock = getMapImageUrl(map?.name);
  return Boolean(stock) && (!map.image_url || map.image_url === stock);
}
