export function countLabel(t, count, oneKey, manyKey) {
  return t(count === 1 ? oneKey : manyKey, { count });
}

export function mapCountsLabel(t, { zones, dinos }) {
  return [
    countLabel(t, zones, "common.oneZone", "common.manyZones"),
    countLabel(t, dinos, "common.oneDino", "common.manyDinos"),
  ].join(" · ");
}
