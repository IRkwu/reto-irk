import { today } from "../src/database.js";
import { assetFileName, nameKey } from "./catalogFiles.mjs";

export const CURRENT_CATALOG = [
  "SELECT id, name, game, image_url FROM maps ORDER BY id",
  "SELECT id, name, game, image_url FROM dinos ORDER BY id",
  "SELECT map_id, dino_id FROM dino_maps",
  "SELECT id, map_id, name, difficulty FROM spawn_zones ORDER BY id",
];

function quote(value) {
  if (value === null) {
    return "NULL";
  }
  return typeof value === "number" ? String(value) : `'${value.replaceAll("'", "''")}'`;
}

function firstByKey(items) {
  const found = new Map();
  for (const item of items) {
    const key = nameKey(item.name);
    if (!found.has(key)) {
      found.set(key, item);
    }
  }
  return found;
}

function isBetterDinoName(current, candidate) {
  const isLowerCase = current === current.toLowerCase() && candidate !== candidate.toLowerCase();
  return isLowerCase || (!current.includes(" ") && candidate.includes(" "));
}

function createPlan() {
  const statements = [];
  const stats = {};
  const count = (label) => {
    stats[label] = (stats[label] ?? 0) + 1;
  };

  return {
    statements,
    stats,
    insert(table, label, fields) {
      const values = Object.values(fields).map((value) => value?.sql ?? quote(value));
      statements.push(`INSERT INTO ${table} (${Object.keys(fields).join(", ")}) VALUES (${values.join(", ")});`);
      count(`Añadido en ${label}`);
    },
    update(table, label, item, fields) {
      const changes = Object.entries(fields).filter(([name, value]) => item[name] !== value);
      if (!changes.length) {
        return;
      }
      if (table === "dinos") {
        changes.push(["updated_at", today()]);
      }
      const assignments = changes.map(([name, value]) => `${name} = ${quote(value)}`);
      statements.push(`UPDATE ${table} SET ${assignments.join(", ")} WHERE id = ${item.id};`);
      count(`Actualizado en ${label}`);
    },
  };
}

function planItems(plan, { table, label, column }, rows, current) {
  const items = firstByKey(current);
  for (const row of rows) {
    const name = row[column];
    const key = nameKey(name);
    const imageUrl = `/assets/${table}/${assetFileName(name)}`;
    const item = items.get(key);
    if (!item) {
      items.set(key, { name });
      plan.insert(table, label, { name, game: row.game, image_url: imageUrl });
      continue;
    }
    const changes = { game: row.game };
    if (!item.image_url?.trim()) {
      changes.image_url = imageUrl;
    }
    if (table === "dinos" && isBetterDinoName(item.name, name)) {
      changes.name = name;
    }
    plan.update(table, label, item, changes);
  }
  return items;
}

function idOf(table, item) {
  return item.id ?? { sql: `(SELECT id FROM ${table} WHERE name = ${quote(item.name)})` };
}

export function planCatalog(catalog, [currentMaps, currentDinos, currentLinks, currentZones]) {
  const plan = createPlan();
  const maps = planItems(plan, { table: "maps", label: "mapas", column: "map_name" }, catalog.maps, currentMaps);
  const dinos = planItems(plan, { table: "dinos", label: "dinos", column: "dino_name" }, catalog.dinos, currentDinos);

  const links = new Set(currentLinks.map((link) => `${link.map_id}|${link.dino_id}`));
  for (const row of catalog.mapDinos) {
    const map = maps.get(nameKey(row.map_name));
    const dino = dinos.get(nameKey(row.dino_name));
    if (!links.has(`${map.id}|${dino.id}`)) {
      plan.insert("dino_maps", "dinos por mapa", { dino_id: idOf("dinos", dino), map_id: idOf("maps", map) });
    }
  }

  for (const row of catalog.zones) {
    const map = maps.get(nameKey(row.map_name));
    const difficulty = row.difficulty || null;
    const sameName = currentZones.filter(
      (zone) => zone.map_id === map.id && nameKey(zone.name) === nameKey(row.zone_name)
    );
    const zone = sameName.find((candidate) => candidate.difficulty === difficulty) ?? sameName[0];
    if (zone) {
      const changes = difficulty ? { name: row.zone_name, difficulty } : { name: row.zone_name };
      plan.update("spawn_zones", "zonas", zone, changes);
    } else {
      plan.insert("spawn_zones", "zonas", { map_id: idOf("maps", map), name: row.zone_name, difficulty });
    }
  }

  return { statements: plan.statements, stats: plan.stats };
}
