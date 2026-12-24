export function countLabel(t, count, oneKey, manyKey) {
  return t(count === 1 ? oneKey : manyKey, { count });
}

export function mapCountsLabel(t, { zones, dinos }) {
  return [
    countLabel(t, zones.length, "common.oneZone", "common.manyZones"),
    countLabel(t, dinos.length, "common.oneDino", "common.manyDinos"),
  ].join(" · ");
}
