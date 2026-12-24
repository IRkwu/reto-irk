from pathlib import Path

from sqlalchemy.orm import Session

from src.models.dino import Dino
from src.models.dino_map import DinoMap
from src.models.map import Map
from src.models.spawn_zone import SpawnZone
from src.utils.catalog_files import Row, asset_file_name, catalog_errors, name_key, read_catalog

STATS = (
    "created_maps",
    "updated_maps",
    "created_dinos",
    "updated_dinos",
    "linked_dinos",
    "created_spawn_zones",
    "updated_spawn_zones",
)


def _should_replace_dino_name(current_name: str, candidate_name: str) -> bool:
    if current_name == current_name.lower() and candidate_name != candidate_name.lower():
        return True

    return " " not in current_name and " " in candidate_name


def _by_key(items: list) -> dict:
    found = {}
    for item in items:
        found.setdefault(name_key(item.name), item)
    return found


def _update(item, changes: dict) -> bool:
    changed = {field: value for field, value in changes.items() if getattr(item, field) != value}
    for field, value in changed.items():
        setattr(item, field, value)
    return bool(changed)


def _import_named(db: Session, model, kind: str, rows: list[Row], stats: dict[str, int]) -> dict:
    items = _by_key(db.query(model).order_by(model.id).all())

    for row in rows:
        name = row[f"{kind}_name"]
        key = name_key(name)
        image_url = f"/assets/{kind}s/{asset_file_name(name)}"
        item = items.get(key)

        if item is None:
            items[key] = model(name=name, game=row["game"], image_url=image_url)
            db.add(items[key])
            stats[f"created_{kind}s"] += 1
            continue

        changes = {"game": row["game"]}
        if not (item.image_url or "").strip():
            changes["image_url"] = image_url
        if model is Dino and _should_replace_dino_name(item.name, name):
            changes["name"] = name
        stats[f"updated_{kind}s"] += _update(item, changes)

    db.flush()
    return items


def _import_links(db: Session, rows: list[Row], maps: dict, dinos: dict, stats: dict[str, int]) -> None:
    linked = {(map_id, dino_id) for map_id, dino_id in db.query(DinoMap.map_id, DinoMap.dino_id)}

    for row in rows:
        pair = (maps[name_key(row["map_name"])].id, dinos[name_key(row["dino_name"])].id)
        if pair not in linked:
            db.add(DinoMap(map_id=pair[0], dino_id=pair[1]))
            stats["linked_dinos"] += 1


def _import_zones(rows: list[Row], maps: dict, stats: dict[str, int]) -> None:
    for row in rows:
        zones = maps[name_key(row["map_name"])].spawn_zones
        name = row["zone_name"]
        difficulty = row["difficulty"] or None
        same_name = [zone for zone in zones if name_key(zone.name) == name_key(name)]

        if not same_name:
            zones.append(SpawnZone(name=name, difficulty=difficulty))
            stats["created_spawn_zones"] += 1
            continue

        zone = min(same_name, key=lambda item: item.difficulty != difficulty)
        changes = {"name": name}
        if difficulty:
            changes["difficulty"] = difficulty
        stats["updated_spawn_zones"] += _update(zone, changes)


def import_ark_catalog(db: Session, data_dir: str | Path) -> dict[str, int]:
    catalog = read_catalog(data_dir)
    errors = catalog_errors(catalog)
    if errors:
        raise ValueError("\n".join(errors))

    stats = dict.fromkeys(STATS, 0)
    maps = _import_named(db, Map, "map", catalog.maps, stats)
    dinos = _import_named(db, Dino, "dino", catalog.dinos, stats)
    _import_links(db, catalog.map_dinos, maps, dinos, stats)
    _import_zones(catalog.spawn_zones, maps, stats)
    db.commit()

    return stats
