export const MAX_TILES = 12;

export function prefersCalm() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function shuffle(items, random = Math.random) {
  const order = [...items];

  for (let index = order.length - 1; index > 0; index -= 1) {
    const other = Math.floor(random() * (index + 1));
    [order[index], order[other]] = [order[other], order[index]];
  }

  return order;
}

function wrap(index, length) {
  return ((index % length) + length) % length;
}

export function visibleTiles(order, position, size) {
  const nearest = Math.round(position);

  return Array.from({ length: size }, (_, index) => {
    const step = index + Math.round((position - index) / size) * size;
    return {
      dino: order[wrap(step, order.length)],
      angle: ((position - index) * 360) / size,
      lit: step === nearest,
    };
  });
}

export function centeredDino(order, position) {
  return order[wrap(Math.round(position), order.length)];
}

export function placeWinner(order, target, winnerId) {
  const next = [...order];
  const from = next.findIndex((dino) => dino.id === winnerId);
  const to = wrap(target, next.length);

  if (from >= 0) {
    [next[from], next[to]] = [next[to], next[from]];
  }

  return next;
}

export function refreshOrder(order, pool) {
  const missing = new Map(pool.map((dino) => [dino.id, dino]));
  const kept = order.filter(({ id }) => missing.delete(id));
  return [...kept, ...missing.values()];
}

export function mixHalf(order, size, turn, random = Math.random) {
  const next = [...order];
  const shown = Array.from({ length: size }, (_, index) =>
    wrap(index + Math.round(-index / size) * size, next.length)
  );
  const spare = next.map((_, index) => index).filter((index) => !shown.includes(index));

  shown.forEach((from, index) => {
    if (index % 2 !== turn) {
      return;
    }
    const options = spare.length ? spare : shown.filter((other) => other !== from);
    const to = options[Math.floor(random() * options.length)];
    [next[from], next[to]] = [next[to], next[from]];
  });

  return next;
}

export function zonePath(count, target, length, random = Math.random) {
  const path = [target];
  let bag = [];

  while (path.length < length) {
    if (!bag.length) {
      bag = shuffle(Array.from({ length: count }, (_, index) => index), random);
    }
    const next = bag.findIndex((index) => index !== path[0]);

    if (next < 0) {
      bag = [];
    } else {
      path.unshift(bag.splice(next, 1)[0]);
    }
  }

  return path;
}

export function walkLength(count) {
  return count === 1 ? 1 : Math.min(24, Math.max(16, count + 8));
}

export function hopDelay(step, total) {
  return 85 + (step / total) ** 4 * 520;
}
