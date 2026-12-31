export const NAME_LIMIT = 55;

export async function listAll(fetchPage, query = {}, pageSize = 200) {
  const items = [];

  for (;;) {
    const page = await fetchPage({ ...query, skip: items.length, limit: pageSize });
    items.push(...page);

    if (page.length < pageSize) {
      return items;
    }
  }
}

export async function mapWithLimit(items, limit, work) {
  const results = new Array(items.length);
  let nextIndex = 0;

  async function runWorker() {
    while (nextIndex < items.length) {
      const index = nextIndex;
      nextIndex += 1;
      results[index] = await work(items[index], index);
    }
  }

  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, runWorker));
  return results;
}

export async function loadMissing(items, limit, loaded, load) {
  const errors = [];
  const missing = items.filter((item) => !loaded.has(item.id));

  await mapWithLimit(missing, limit, async (item) => {
    try {
      loaded.set(item.id, await load(item));
    } catch (err) {
      errors.push(err);
    }
  });

  if (errors.length) {
    throw errors[0];
  }
  return items.map((item) => loaded.get(item.id));
}

export function newestFirst(items) {
  return [...items].sort((a, b) => b.id - a.id);
}

export function normalizeText(value) {
  return String(value || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[\s_-]/g, "");
}

export function matchesText(value, query) {
  return normalizeText(value).includes(normalizeText(query));
}

export function shorten(text, max = 24) {
  const value = text.trim();
  return value.length > max ? `${value.slice(0, max - 1)}…` : value;
}

export function byName(a, b) {
  return a.name.localeCompare(b.name, "es");
}
