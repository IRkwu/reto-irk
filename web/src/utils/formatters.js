export function indexById(items = []) {
  return new Map(items.map((item) => [item.id, item]));
}
